using System.ComponentModel;
using System.Runtime.CompilerServices;

namespace GitQuickly.Models
{
    public class MirrorStation : INotifyPropertyChanged
    {
        private string _name = string.Empty;
        private string _urlPrefix = string.Empty;
        private string _format = "{prefix}{url}";
        private bool _enabled = true;
        private bool _isBuiltIn;

        public MirrorStation() { }

        public MirrorStation(string name, string urlPrefix, string format)
        {
            _name = name;
            _urlPrefix = urlPrefix;
            _format = format;
        }

        public string Name
        {
            get => _name;
            set { _name = value; OnPropertyChanged(); }
        }

        public string UrlPrefix
        {
            get => _urlPrefix;
            set { _urlPrefix = value; OnPropertyChanged(); }
        }

        public string Format
        {
            get => _format;
            set { _format = value; OnPropertyChanged(); }
        }

        public bool Enabled
        {
            get => _enabled;
            set { _enabled = value; OnPropertyChanged(); }
        }

        public bool IsBuiltIn
        {
            get => _isBuiltIn;
            set { _isBuiltIn = value; OnPropertyChanged(); }
        }

        public event PropertyChangedEventHandler? PropertyChanged;

        protected void OnPropertyChanged([CallerMemberName] string propertyName = "")
        {
            PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(propertyName));
        }
    }
}
