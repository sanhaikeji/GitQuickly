using GitQuickly.Helpers;
using System;
using System.Collections.ObjectModel;
using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Text.Json.Serialization;

namespace GitQuickly.Models
{
    public enum DownloadStatus
    {
        Pending,
        Running,
        Paused,
        Completed,
        Failed,
        Canceled
    }

    public class DownloadTask : INotifyPropertyChanged
    {
        private string _id = Guid.NewGuid().ToString("N");
        private string _originalUrl = string.Empty;
        private string _resolvedUrl = string.Empty;
        private string _fileName = string.Empty;
        private string _saveFolder = string.Empty;
        private string _savePath = string.Empty;
        private long _totalBytes;
        private long _downloadedBytes;
        private double _progress;
        private DownloadStatus _status = DownloadStatus.Pending;
        private string _statusMessage = string.Empty;
        private DateTime _createdAt = DateTime.Now;
        private DateTime? _completedAt;
        private int _threadCount = 4;
        private bool _supportsRange;
        private ObservableCollection<DownloadSegment> _segments = new();

        public string Id
        {
            get => _id;
            set { _id = value; OnPropertyChanged(); }
        }

        public string OriginalUrl
        {
            get => _originalUrl;
            set { _originalUrl = value; OnPropertyChanged(); }
        }

        public string ResolvedUrl
        {
            get => _resolvedUrl;
            set { _resolvedUrl = value; OnPropertyChanged(); }
        }

        public string FileName
        {
            get => _fileName;
            set { _fileName = value; OnPropertyChanged(); }
        }

        public string SaveFolder
        {
            get => _saveFolder;
            set { _saveFolder = value; OnPropertyChanged(); }
        }

        public string SavePath
        {
            get => _savePath;
            set { _savePath = value; OnPropertyChanged(); OnPropertyChanged(nameof(HasSavePath)); }
        }

        public long TotalBytes
        {
            get => _totalBytes;
            set
            {
                _totalBytes = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(SizeText));
            }
        }

        public long DownloadedBytes
        {
            get => _downloadedBytes;
            set
            {
                _downloadedBytes = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(SizeText));
                Progress = TotalBytes > 0 ? (double)value / TotalBytes * 100.0 : 0.0;
            }
        }

        public double Progress
        {
            get => _progress;
            set
            {
                _progress = value;
                OnPropertyChanged();
                OnPropertyChanged(nameof(StatusText));
            }
        }

        public DownloadStatus Status
        {
            get => _status;
            set { _status = value; OnPropertyChanged(); OnPropertyChanged(nameof(StatusText)); OnPropertyChanged(nameof(IsRunning)); OnPropertyChanged(nameof(IsPaused)); OnPropertyChanged(nameof(IsCompleted)); OnPropertyChanged(nameof(IsFailed)); OnPropertyChanged(nameof(IsActive)); }
        }

        public string StatusMessage
        {
            get => _statusMessage;
            set { _statusMessage = value; OnPropertyChanged(); }
        }

        public DateTime CreatedAt
        {
            get => _createdAt;
            set { _createdAt = value; OnPropertyChanged(); }
        }

        public DateTime? CompletedAt
        {
            get => _completedAt;
            set { _completedAt = value; OnPropertyChanged(); }
        }

        public int ThreadCount
        {
            get => _threadCount;
            set { _threadCount = value; OnPropertyChanged(); }
        }

        public bool SupportsRange
        {
            get => _supportsRange;
            set { _supportsRange = value; OnPropertyChanged(); }
        }

        public ObservableCollection<DownloadSegment> Segments
        {
            get => _segments;
            set { _segments = value; OnPropertyChanged(); }
        }

        [JsonIgnore]
        public string StatusText => Status switch
        {
            DownloadStatus.Pending => "等待中",
            DownloadStatus.Running => $"下载中 {Progress:F1}%",
            DownloadStatus.Paused => "已暂停",
            DownloadStatus.Completed => "已完成",
            DownloadStatus.Failed => $"失败: {StatusMessage}",
            DownloadStatus.Canceled => "已取消",
            _ => Status.ToString()
        };

        [JsonIgnore]
        public bool IsRunning => Status == DownloadStatus.Running;

        [JsonIgnore]
        public bool IsPaused => Status == DownloadStatus.Paused;

        [JsonIgnore]
        public bool IsCompleted => Status == DownloadStatus.Completed;

        [JsonIgnore]
        public bool IsFailed => Status == DownloadStatus.Failed || Status == DownloadStatus.Canceled;

        [JsonIgnore]
        public bool IsActive => Status == DownloadStatus.Running || Status == DownloadStatus.Paused;

        [JsonIgnore]
        public bool HasSavePath => !string.IsNullOrEmpty(SavePath);

        [JsonIgnore]
        public string SizeText => ByteSizeFormatter.FormatProgress(DownloadedBytes, TotalBytes);

        public event PropertyChangedEventHandler? PropertyChanged;

        protected void OnPropertyChanged([CallerMemberName] string propertyName = "")
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
