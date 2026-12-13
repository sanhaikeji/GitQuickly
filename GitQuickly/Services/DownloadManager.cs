using GitQuickly.Models;
using System;
using System.Collections.Generic;
using System.Collections.ObjectModel;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Threading;
using System.Threading.Tasks;

namespace GitQuickly.Services
{
    public class DownloadManager
    {
        private static readonly Lazy<DownloadManager> _instance = new(() => new DownloadManager());
        public static DownloadManager Instance => _instance.Value;

        private readonly ObservableCollection<DownloadTask> _tasks = new();
        private readonly SemaphoreSlim _semaphore = new(3, 3);
        private readonly Dictionary<DownloadTask, CancellationTokenSource> _cancellationTokens = new();
        private readonly string _statePath;

        public ObservableCollection<DownloadTask> Tasks => _tasks;

        private DownloadManager()
        {
            var localAppData = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            var folder = Path.Combine(localAppData, "GitQuickly");
            Directory.CreateDirectory(folder);
            _statePath = Path.Combine(folder, "tasks.json");
            LoadTasks();
        }

        public DownloadTask CreateTask(string originalUrl, string resolvedUrl, string fileName, string saveFolder, int threadCount = 4)
        {
            var task = new DownloadTask
            {
                OriginalUrl = originalUrl,
                ResolvedUrl = resolvedUrl,
                FileName = fileName,
                SaveFolder = saveFolder,
                SavePath = Path.Combine(saveFolder, fileName),
                ThreadCount = threadCount,
                Status = DownloadStatus.Pending
            };

            var uiContext = SynchronizationContext.Current;
            _tasks.Insert(0, task);
            SaveTasks();
            _ = RunTaskAsync(task, uiContext);
            return task;
        }

        private class UiProgress<T> : IProgress<T>
        {
            private readonly SynchronizationContext _context;
            private readonly Action<T> _handler;

            public UiProgress(SynchronizationContext context, Action<T> handler)
            {
                _context = context;
                _handler = handler;
            }

            public void Report(T value)
            {
                if (_context != null)
                {
                    _context.Post(_ => _handler(value), null);
                }
                else
                {
                    _handler(value);
                }
            }
        }

        public async Task RunTaskAsync(DownloadTask task, SynchronizationContext? uiContext = null)
        {
            if (task.Status != DownloadStatus.Pending && task.Status != DownloadStatus.Paused) return;

            await _semaphore.WaitAsync();
            var cts = new CancellationTokenSource();
            lock (_cancellationTokens)
            {
                _cancellationTokens[task] = cts;
            }

            try
            {
                if (task.Status == DownloadStatus.Pending || task.Status == DownloadStatus.Paused)
                {
                    task.Status = DownloadStatus.Running;
                    task.StatusMessage = "排队完成，开始下载";

                    IProgress<long> byteProgress = uiContext != null
                        ? new UiProgress<long>(uiContext, delta => task.DownloadedBytes += delta)
                        : new Progress<long>(delta => task.DownloadedBytes += delta);

                    var service = new DownloadService();
                    await service.DownloadAsync(task, byteProgress, cts.Token);
                }
            }
            catch (OperationCanceledException)
            {
                if (task.Status != DownloadStatus.Canceled)
                {
                    task.Status = DownloadStatus.Paused;
                    task.StatusMessage = "已暂停";
                }
            }
            catch (Exception ex)
            {
                task.Status = DownloadStatus.Failed;
                task.StatusMessage = ex.Message;
            }
            finally
            {
                lock (_cancellationTokens)
                {
                    _cancellationTokens.Remove(task);
                }
                _semaphore.Release();
                SaveTasks();
            }
        }

        public void PauseTask(DownloadTask task)
        {
            if (task.Status == DownloadStatus.Running)
            {
                lock (_cancellationTokens)
                {
                    if (_cancellationTokens.TryGetValue(task, out var cts))
                    {
                        cts.Cancel();
                    }
                }
            }
        }

        public void ResumeTask(DownloadTask task)
        {
            if (task.Status == DownloadStatus.Paused || task.Status == DownloadStatus.Failed)
            {
                task.Status = DownloadStatus.Pending;
                SaveTasks();
                var uiContext = SynchronizationContext.Current;
                _ = RunTaskAsync(task, uiContext);
            }
        }

        public void RestartTask(DownloadTask task)
        {
            task.Status = DownloadStatus.Pending;
            task.DownloadedBytes = 0;
            task.Progress = 0;
            task.StatusMessage = string.Empty;
            task.Segments.Clear();
            SaveTasks();
            var uiContext = SynchronizationContext.Current;
            _ = RunTaskAsync(task, uiContext);
        }

        public void CancelTask(DownloadTask task)
        {
            if (task.Status == DownloadStatus.Running || task.Status == DownloadStatus.Pending || task.Status == DownloadStatus.Paused)
            {
                task.Status = DownloadStatus.Canceled;
                SaveTasks();
            }
        }

        public void RemoveTask(DownloadTask task)
        {
            _tasks.Remove(task);
            SaveTasks();
        }

        public void RetryTask(DownloadTask task)
        {
            RestartTask(task);
        }

        public void SaveTasks()
        {
            try
            {
                var json = JsonSerializer.Serialize(_tasks, new JsonSerializerOptions { WriteIndented = true });
                File.WriteAllText(_statePath, json);
            }
            catch { /* 持久化失败不阻塞主流程 */ }
        }

        public void LoadTasks()
        {
            if (!File.Exists(_statePath)) return;

            try
            {
                var json = File.ReadAllText(_statePath);
                var tasks = JsonSerializer.Deserialize<ObservableCollection<DownloadTask>>(json);
                if (tasks != null)
                {
                    foreach (var task in tasks)
                    {
                        if (task.Status == DownloadStatus.Running)
                        {
                            task.Status = DownloadStatus.Paused;
                            task.StatusMessage = "程序重启后暂停";
                        }
                        _tasks.Add(task);
                    }
                }
            }
            catch { /* 加载失败则清空 */ }
        }
    }
}
