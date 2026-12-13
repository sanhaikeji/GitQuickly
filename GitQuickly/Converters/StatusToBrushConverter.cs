using GitQuickly.Models;
using Microsoft.UI.Xaml.Data;
using Microsoft.UI.Xaml.Media;
using System;

namespace GitQuickly.Converters
{
    public class StatusToBrushConverter : IValueConverter
    {
        public object Convert(object value, Type targetType, object parameter, string language)
        {
            if (value is DownloadStatus status)
            {
                return status switch
                {
                    DownloadStatus.Completed => new SolidColorBrush(Windows.UI.Color.FromArgb(255, 16, 124, 16)),
                    DownloadStatus.Running => new SolidColorBrush(Windows.UI.Color.FromArgb(255, 0, 120, 212)),
                    DownloadStatus.Paused => new SolidColorBrush(Windows.UI.Color.FromArgb(255, 255, 160, 0)),
                    DownloadStatus.Failed or DownloadStatus.Canceled => new SolidColorBrush(Windows.UI.Color.FromArgb(255, 196, 43, 28)),
                    _ => new SolidColorBrush(Windows.UI.Color.FromArgb(255, 128, 128, 128)),
                };
            }
            return new SolidColorBrush(Windows.UI.Color.FromArgb(255, 128, 128, 128));
        }

        public object ConvertBack(object value, Type targetType, object parameter, string language)
        {
            throw new NotImplementedException();
        }
    }
}
