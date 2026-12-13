using GitQuickly.Models;
using GitQuickly.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Media.Animation;
using System;
using System.Diagnostics;
using System.IO;
using System.Linq;

namespace GitQuickly
{
    public sealed partial class TasksPage : Page
    {
        public TasksPage()
        {
            InitializeComponent();
            InitializeBindings();
        }

        private void InitializeBindings()
        {
            TaskListView.ItemsSource = DownloadManager.Instance.Tasks;

            DownloadManager.Instance.Tasks.CollectionChanged += (s, e) =>
            {
                UpdateEmptyState();
                ApplyListAnimationsIfNeeded();
            };
            UpdateEmptyState();
            ApplyListAnimationsIfNeeded();
        }

        private void ApplyListAnimationsIfNeeded()
        {
            if (UiModeService.Current != UiMode.Motrix) return;

            TaskListView.ItemContainerTransitions.Clear();
            TaskListView.ItemContainerTransitions.Add(new EntranceThemeTransition { IsStaggeringEnabled = true });
        }

        private void UpdateEmptyState()
        {
            EmptyTasksText.Visibility = DownloadManager.Instance.Tasks.Count == 0
                ? Visibility.Visible
                : Visibility.Collapsed;
        }

        private void TaskButton_Click(object sender, RoutedEventArgs e)
        {
            if (sender is not Button button) return;
            var task = GetTaskFromContainer(button);
            if (task == null) return;

            string action = button.Tag as string ?? string.Empty;
            switch (action)
            {
                case "pause":
                    DownloadManager.Instance.PauseTask(task);
                    break;
                case "resume":
                    DownloadManager.Instance.ResumeTask(task);
                    break;
                case "retry":
                    DownloadManager.Instance.RetryTask(task);
                    break;
                case "open":
                    try
                    {
                        string path = task.SavePath;
                        if (File.Exists(path))
                        {
                            Process.Start(new ProcessStartInfo("explorer.exe", $"/select,\"{path}\"")
                            {
                                UseShellExecute = true
                            });
                        }
                        else if (Directory.Exists(task.SaveFolder))
                        {
                            Process.Start(new ProcessStartInfo("explorer.exe", $"\"{task.SaveFolder}\"")
                            {
                                UseShellExecute = true
                            });
                        }
                    }
                    catch (Exception ex)
                    {
                        ShowError($"打开文件夹失败：{ex.Message}");
                    }
                    break;
                case "remove":
                    DownloadManager.Instance.RemoveTask(task);
                    break;
            }
        }

        private static DownloadTask? GetTaskFromContainer(FrameworkElement element)
        {
            var current = element;
            while (current != null)
            {
                if (current.DataContext is DownloadTask task) return task;
                var parent = Microsoft.UI.Xaml.Media.VisualTreeHelper.GetParent(current);
                current = parent as FrameworkElement;
            }
            return null;
        }

        private void ClearCompleted_Click(object sender, RoutedEventArgs e)
        {
            var completed = DownloadManager.Instance.Tasks.Where(t => t.Status == DownloadStatus.Completed).ToList();
            foreach (var task in completed)
            {
                DownloadManager.Instance.RemoveTask(task);
            }
        }

        private void RetryAllFailed_Click(object sender, RoutedEventArgs e)
        {
            var failed = DownloadManager.Instance.Tasks
                .Where(t => t.Status == DownloadStatus.Failed || t.Status == DownloadStatus.Canceled)
                .ToList();
            foreach (var task in failed)
            {
                DownloadManager.Instance.RetryTask(task);
            }
        }

        private void ShowError(string message)
        {
            var dialog = new ContentDialog
            {
                Title = "错误",
                Content = message,
                CloseButtonText = "确定",
                XamlRoot = this.XamlRoot
            };
            _ = dialog.ShowAsync();
        }
    }
}