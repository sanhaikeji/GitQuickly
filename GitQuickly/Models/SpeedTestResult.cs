using System.ComponentModel;
using System.Runtime.CompilerServices;

namespace GitQuickly.Models
{
    public class SpeedTestResult : INotifyPropertyChanged
    {
        private MirrorStation _station = new();
        private string _resolvedUrl = string.Empty;
        private double _latencyMs;
        private bool _success;
        private string _errorMessage = string.Empty;

        public SpeedTestResult() { }

        public SpeedTestResult(MirrorStation station, string resolvedUrl, double latencyMs, bool success, string errorMessage)
        {
            _station = station;
            _resolvedUrl = resolvedUrl;
            _latencyMs = latencyMs;
            _success = success;
            _errorMessage = errorMessage;
        }

        public MirrorStation Station
        {
            get => _station;
            set { _station = value; OnPropertyChanged(); }
        }

        public string ResolvedUrl
        {
            get => _resolvedUrl;
            set { _resolvedUrl = value; OnPropertyChanged(); }
        }

        public double LatencyMs
        {
            get => _latencyMs;
            set { _latencyMs = value; OnPropertyChanged(); OnPropertyChanged(nameof(LatencyText)); OnPropertyChanged(nameof(StatusText)); }
        }

        public bool Success
        {
            get => _success;
            set { _success = value; OnPropertyChanged(); OnPropertyChanged(nameof(StatusText)); }
        }

        public string ErrorMessage
        {
            get => _errorMessage;
            set { _errorMessage = value; OnPropertyChanged(); OnPropertyChanged(nameof(StatusText)); }
        }

        public string LatencyText => Success ? $"{_latencyMs:F1} ms" : "--";

        public string StatusText => Success ? "可用" : (string.IsNullOrEmpty(ErrorMessage) ? "失败" : ErrorMessage);

        public event PropertyChangedEventHandler? PropertyChanged;

        protected void OnPropertyChanged([CallerMemberName] string propertyName = "")
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
