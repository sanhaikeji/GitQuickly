using GitQuickly.Models;
using GitQuickly.Services;
using Microsoft.UI.Xaml;
using Microsoft.UI.Xaml.Controls;
using Microsoft.UI.Xaml.Input;
using Microsoft.UI.Xaml.Navigation;
using System;
using System.Collections.ObjectModel;
using System.IO;
using System.Linq;
using Windows.Storage.Pickers;
using WinRT.Interop;

namespace GitQuickly
{
    public sealed partial class DownloadPage : Page
    {
        private readonly SpeedTestService _speedTestService = new();
        private readonly ObservableCollection<SpeedTestResult> _speedResults = new();

        public DownloadPage()
        {
            InitializeComponent();
            InitializeDefaults();
            InitializeBindings();
        }

        protected override void OnNavigatedTo(NavigationEventArgs e)
        {
            base.OnNavigatedTo(e);
            InitializeDefaults();
        }

        private void InitializeDefaults()
        {
            string defaultFolder = SettingsService.Get("DefaultDownloadFolder")
                ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
            SaveFolderTextBox.Text = defaultFolder;

            if (SettingsService.Get("DefaultThreadCount") is string threadText && int.TryParse(threadText, out int threadCount))
            {
                threadCount = Math.Clamp(threadCount, 1, 64);
                ThreadCountTextBox.Text = threadCount.ToString();
                ThreadCountText.Text = threadCount.ToString();
            }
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

        private void ThreadCountTextBox_TextChanged(object sender, TextChangedEventArgs e)
        {
            if (ThreadCountText == null) return;

            if (int.TryParse(ThreadCountTextBox.Text, out int value))
            {
                value = Math.Clamp(value, 1, 64);
                ThreadCountText.Text = value.ToString();
            }
            else
            {
                ThreadCountText.Text = "4";
            }
        }

        private void UrlTextBox_KeyDown(object sender, KeyRoutedEventArgs e)
        {
            if (e.Key == Windows.System.VirtualKey.Enter)
            {
                TestButton_Click(sender, e);
            }
        }

        private async void TestButton_Click(object sender, RoutedEventArgs e)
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

            if (MirrorProvider.TryResolveGitHubArchiveUrl(url, out var archiveUrl))
            {
                url = archiveUrl;
                UrlTextBox.Text = archiveUrl;
                SetStatus("已识别为 GitHub 仓库，将下载 main 分支源码 ZIP", InfoBarSeverity.Informational);
            }

            SetStatus("正在检测加速站...", InfoBarSeverity.Informational);
            _speedResults.Clear();
            ResolvedUrlTextBox.Text = string.Empty;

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
                    ResolvedUrlTextBox.Text = best.ResolvedUrl;
                    ResultListView.SelectedItem = best;
                    FileNameTextBox.Text = MirrorProvider.ExtractFileName(best.ResolvedUrl);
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
        }

        private void ResultListView_SelectionChanged(object sender, SelectionChangedEventArgs e)
        {
            if (ResultListView.SelectedItem is SpeedTestResult result)
            {
                ResolvedUrlTextBox.Text = result.ResolvedUrl;
                FileNameTextBox.Text = MirrorProvider.ExtractFileName(result.ResolvedUrl);
            }
        }

        private async void BrowseButton_Click(object sender, RoutedEventArgs e)
        {
            var picker = new FolderPicker
            {
                SuggestedStartLocation = PickerLocationId.Downloads,
                ViewMode = PickerViewMode.List
            };
            picker.FileTypeFilter.Add("*");

            if (App.MainWindow != null)
            {
                InitializeWithWindow.Initialize(picker, WindowNative.GetWindowHandle(App.MainWindow));
            }

            var folder = await picker.PickSingleFolderAsync();
            if (folder != null)
            {
                SaveFolderTextBox.Text = folder.Path;
            }
        }

        private void AddTaskButton_Click(object sender, RoutedEventArgs e)
        {
            string originalUrl = UrlTextBox.Text.Trim();
            string resolvedUrl = ResolvedUrlTextBox.Text.Trim();
            string saveFolder = SaveFolderTextBox.Text.Trim();
            string fileName = FileNameTextBox.Text.Trim();

            if (string.IsNullOrWhiteSpace(originalUrl))
            {
                SetStatus("请输入下载链接", InfoBarSeverity.Warning);
                return;
            }

            if (string.IsNullOrWhiteSpace(resolvedUrl))
            {
                SetStatus("请先点击“测速并选择”生成下载地址", InfoBarSeverity.Warning);
                return;
            }

            if (string.IsNullOrWhiteSpace(saveFolder))
            {
                saveFolder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), "Downloads");
            }

            if (string.IsNullOrWhiteSpace(fileName))
            {
                fileName = MirrorProvider.ExtractFileName(resolvedUrl);
            }

            if (!int.TryParse(ThreadCountTextBox.Text, out int threadCount))
            {
                threadCount = 4;
            }
            threadCount = Math.Clamp(threadCount, 1, 64);

            DownloadManager.Instance.CreateTask(originalUrl, resolvedUrl, fileName, saveFolder, threadCount);
            SetStatus($"已添加任务：{fileName}", InfoBarSeverity.Success);

            if (App.MainWindow is MainWindow mainWindow)
            {
                mainWindow.NavigateTo(typeof(TasksPage));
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