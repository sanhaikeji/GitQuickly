using GitQuickly.Models;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace GitQuickly.Services
{
    public class DownloadService
    {
        private readonly HttpClient _httpClient;

        public DownloadService()
        {
            _httpClient = new HttpClient();
            _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("GitQuickly/1.0");
            _httpClient.Timeout = TimeSpan.FromSeconds(30);
        }

        public async Task PrepareAsync(DownloadTask task, CancellationToken cancellationToken = default)
        {
            task.Status = DownloadStatus.Running;
            task.StatusMessage = "探测资源...";

            try
            {
                using var headRequest = new HttpRequestMessage(HttpMethod.Head, task.ResolvedUrl);
                using var headResponse = await _httpClient.SendAsync(headRequest, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
                headResponse.EnsureSuccessStatusCode();

                task.TotalBytes = headResponse.Content.Headers.ContentLength ?? 0;
                var acceptRanges = headResponse.Headers.AcceptRanges;
                task.SupportsRange = acceptRanges != null && acceptRanges.Contains("bytes");

                if (task.TotalBytes <= 0)
                {
                    task.SupportsRange = false;
                }

                BuildSegments(task);
            }
            catch (Exception ex)
            {
                task.Status = DownloadStatus.Failed;
                task.StatusMessage = ex.Message;
                throw;
            }
        }

        public async Task DownloadAsync(DownloadTask task, IProgress<long>? byteProgress = null, CancellationToken cancellationToken = default)
        {
            bool isResuming = task.Segments.Count > 0 && task.DownloadedBytes > 0;
            if (!isResuming)
            {
                await PrepareAsync(task, cancellationToken);
            }

            task.Status = DownloadStatus.Running;
            task.StatusMessage = isResuming ? "恢复下载中..." : "下载中...";

            var tempPath = task.SavePath + ".tmp";
            Directory.CreateDirectory(Path.GetDirectoryName(task.SavePath)!);

            // 预分配文件大小，然后关闭；各分段自行以 FileShare.Write 打开写入
            var fileMode = isResuming && File.Exists(tempPath) ? FileMode.OpenOrCreate : FileMode.Create;
            using (var prepareStream = new FileStream(tempPath, fileMode, FileAccess.Write, FileShare.None))
            {
                if (task.TotalBytes > 0 && prepareStream.Length != task.TotalBytes)
                {
                    prepareStream.SetLength(task.TotalBytes);
                }
            }

            var segmentProgress = new Progress<long>(downloadedDelta =>
            {
                byteProgress?.Report(downloadedDelta);
            });

            try
            {
                if (task.SupportsRange && task.Segments.Count > 1)
                {
                    var tasks = task.Segments.Select(s => DownloadSegmentAsync(task.ResolvedUrl, s, tempPath, segmentProgress, cancellationToken)).ToArray();
                    await Task.WhenAll(tasks);
                }
                else
                {
                    await DownloadSingleAsync(task, tempPath, segmentProgress, cancellationToken);
                }

                File.Move(tempPath, task.SavePath, true);

                task.Status = DownloadStatus.Completed;
                task.StatusMessage = string.Empty;
                task.CompletedAt = DateTime.Now;
                task.Progress = 100.0;
            }
            catch (OperationCanceledException)
            {
                task.Status = DownloadStatus.Canceled;
                task.StatusMessage = "用户取消";
                throw;
            }
            catch (Exception ex)
            {
                task.Status = DownloadStatus.Failed;
                task.StatusMessage = ex.Message;
                throw;
            }
        }

        private void BuildSegments(DownloadTask task)
        {
            task.Segments.Clear();

            if (!task.SupportsRange || task.TotalBytes <= 0)
            {
                task.Segments.Add(new DownloadSegment
                {
                    Index = 0,
                    Start = 0,
                    End = task.TotalBytes > 0 ? task.TotalBytes - 1 : 0,
                    Status = "Pending"
                });
                return;
            }

            long chunkSize = task.TotalBytes / task.ThreadCount;
            if (chunkSize < 64 * 1024)
            {
                chunkSize = 64 * 1024;
            }

            int index = 0;
            for (long start = 0; start < task.TotalBytes; start += chunkSize)
            {
                long end = Math.Min(start + chunkSize - 1, task.TotalBytes - 1);
                task.Segments.Add(new DownloadSegment
                {
                    Index = index++,
                    Start = start,
                    End = end,
                    Status = "Pending"
                });
                if (index >= task.ThreadCount && end < task.TotalBytes - 1)
                {
                    // 保持线程数限制，将剩余部分合并到最后一个段
                    task.Segments[^1].End = task.TotalBytes - 1;
                    break;
                }
            }
        }

        private async Task DownloadSegmentAsync(string url, DownloadSegment segment, string tempPath, IProgress<long> progress, CancellationToken cancellationToken)
        {
            segment.Status = "Running";
            long resumeFrom = segment.Start + segment.Downloaded;
            if (resumeFrom > segment.End)
            {
                segment.IsCompleted = true;
                segment.Status = "Completed";
                return;
            }

            using var request = new HttpRequestMessage(HttpMethod.Get, url);
            request.Headers.Range = new System.Net.Http.Headers.RangeHeaderValue(resumeFrom, segment.End);

            using var response = await _httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            response.EnsureSuccessStatusCode();

            using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var fileStream = new FileStream(tempPath, FileMode.Open, FileAccess.Write, FileShare.Write, bufferSize: 64 * 1024, useAsync: true);
            fileStream.Seek(resumeFrom, SeekOrigin.Begin);

            byte[] buffer = new byte[64 * 1024];
            long lastReported = segment.Downloaded;

            while (true)
            {
                int read = await stream.ReadAsync(buffer, cancellationToken);
                if (read == 0) break;

                await fileStream.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
                segment.Downloaded += read;

                long delta = segment.Downloaded - lastReported;
                if (delta >= 64 * 1024 || segment.Downloaded >= segment.Length)
                {
                    progress.Report(delta);
                    lastReported = segment.Downloaded;
                }
            }

            segment.IsCompleted = true;
            segment.Status = "Completed";
        }

        private async Task DownloadSingleAsync(DownloadTask task, string tempPath, IProgress<long> progress, CancellationToken cancellationToken)
        {
            using var response = await _httpClient.GetAsync(task.ResolvedUrl, HttpCompletionOption.ResponseHeadersRead, cancellationToken);
            response.EnsureSuccessStatusCode();

            using var stream = await response.Content.ReadAsStreamAsync(cancellationToken);
            using var fileStream = new FileStream(tempPath, FileMode.Open, FileAccess.Write, FileShare.Write, bufferSize: 64 * 1024, useAsync: true);

            var segment = task.Segments[0];
            segment.Status = "Running";

            byte[] buffer = new byte[64 * 1024];
            long lastReported = 0;
            segment.Downloaded = 0;

            while (true)
            {
                int read = await stream.ReadAsync(buffer, cancellationToken);
                if (read == 0) break;

                await fileStream.WriteAsync(buffer.AsMemory(0, read), cancellationToken);
                segment.Downloaded += read;
                task.TotalBytes = Math.Max(task.TotalBytes, segment.Downloaded);

                long delta = segment.Downloaded - lastReported;
                if (delta >= 64 * 1024)
                {
                    progress.Report(delta);
                    lastReported = segment.Downloaded;
                }
            }

            segment.IsCompleted = true;
            segment.Status = "Completed";
        }
    }
}
