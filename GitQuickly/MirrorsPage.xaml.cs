using GitQuickly.Models;
using GitQuickly.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using System;
using System.Collections.ObjectModel;
using System.Linq;

namespace GitQuickly
{
    public sealed partial class MirrorsPage : Page
    {
        private readonly SpeedTestService _speedTestService = new();
        private readonly ObservableCollection<SpeedTestResult> _speedResults = new();

        public MirrorsPage()
        {
            InitializeComponent();
            InitializeBindings();
        }

        private void InitializeBindings()
        {
            ResultListView.ItemsSource = _speedResults;

            _speedResults.CollectionChanged += (s, e) =>
            {
                EmptyResultsText.Visibility = _speedResults.Count == 0
                    ? Visibility.Visible
                    : Visibility.Collapsed;
            };
            EmptyResultsText.Visibility = Visibility.Visible;
        }

        private void UrlTextBox_KeyDown(object sender, KeyRoutedEventArgs e)
        {
            if (e.Key == Windows.System.VirtualKey.Enter)
            {
                RetestButton_Click(sender, e);
            }
        }

        private async void RetestButton_Click(object sender, RoutedEventArgs e)
        {
            string url = UrlTextBox.Text.Trim();
            if (string.IsNullOrWhiteSpace(url))
            {
                SetStatus("请输入下载链接", InfoBarSeverity.Warning);
                return;
            }

            if (!Uri.TryCreate(url, UriKind.Absolute, out _))
            {
                SetStatus("链接格式不正确", InfoBarSeverity.Warning);
                return;
            }

            SetStatus("正在检测加速站...", InfoBarSeverity.Informational);
            RetestButton.IsEnabled = false;
            _speedResults.Clear();

            try
            {
                var stations = MirrorProvider.GetBuiltInStations();
                var results = await _speedTestService.TestAllAsync(stations, url);

                foreach (var result in results)
                {
                    _speedResults.Add(result);
                }

                var best = results.FirstOrDefault(r => r.Success);
                if (best != null)
                {
                    SetStatus($"检测完成，最佳加速站：{best.Station.Name} ({best.LatencyMs:F1} ms)", InfoBarSeverity.Success);
                }
                else
                {
                    SetStatus("所有加速站均不可用，请检查链接或网络", InfoBarSeverity.Error);
                }
            }
            catch (Exception ex)
            {
                SetStatus($"测速失败：{ex.Message}", InfoBarSeverity.Error);
            }
            finally
            {
                RetestButton.IsEnabled = true;
            }
        }

        private void SetStatus(string message, InfoBarSeverity severity)
        {
            StatusInfoBar.Message = message;
            StatusInfoBar.Severity = severity;
            StatusInfoBar.IsOpen = true;
        }
    }
}