using System.ComponentModel;
using System.Runtime.CompilerServices;
using System.Text.Json.Serialization;

namespace GitQuickly.Models
{
    public class DownloadSegment : INotifyPropertyChanged
    {
        private int _index;
        private long _start;
        private long _end;
        private long _downloaded;
        private double _progress;
        private bool _isCompleted;
        private string _status = "Pending";

        public int Index
        {
            get => _index;
            set { _index = value; OnPropertyChanged(); }
        }

        public long Start
        {
            get => _start;
            set { _start = value; OnPropertyChanged(); }
        }

        public long End
        {
            get => _end;
            set { _end = value; OnPropertyChanged(); }
        }

        public long Length => End - Start + 1;

        public long Downloaded
        {
            get => _downloaded;
            set
            {
                _downloaded = value;
                OnPropertyChanged();
                Progress = Length > 0 ? (double)value / Length * 100.0 : 0.0;
            }
        }

        public double Progress
        {
            get => _progress;
            set { _progress = value; OnPropertyChanged(); }
        }

        public bool IsCompleted
        {
            get => _isCompleted;
            set { _isCompleted = value; OnPropertyChanged(); }
        }

        public string Status
        {
            get => _status;
            set { _status = value; OnPropertyChanged(); }
        }

        [JsonIgnore]
        public string RangeHeader => $"bytes={Start}-{End}";

        public event PropertyChangedEventHandler? PropertyChanged;

        protected void OnPropertyChanged([CallerMemberName] string propertyName = "")
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
