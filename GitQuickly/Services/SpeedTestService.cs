using GitQuickly.Models;
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net.Http;
using System.Threading.Tasks;

namespace GitQuickly.Services
{
    public class SpeedTestService
    {
        private readonly HttpClient _httpClient;

        public SpeedTestService()
        {
            _httpClient = new HttpClient();
            _httpClient.DefaultRequestHeaders.UserAgent.ParseAdd("GitQuickly/1.0");
            _httpClient.Timeout = TimeSpan.FromSeconds(8);
        }

        public async Task<List<SpeedTestResult>> TestAllAsync(IEnumerable<MirrorStation> stations, string originalUrl)
        {
            var tasks = stations
                .Where(s => s.Enabled)
                .Select(s => TestSingleAsync(s, originalUrl))
                .ToArray();

            var results = await Task.WhenAll(tasks);

            return results
                .OrderBy(r => !r.Success)
                .ThenBy(r => r.LatencyMs)
                .ToList();
        }

        public async Task<SpeedTestResult> TestSingleAsync(MirrorStation station, string originalUrl)
        {
            string resolvedUrl = MirrorProvider.BuildMirrorUrl(station, originalUrl);
            var sw = Stopwatch.StartNew();
            try
            {
                using var request = new HttpRequestMessage(HttpMethod.Head, resolvedUrl);
                using var response = await _httpClient.SendAsync(request, HttpCompletionOption.ResponseHeadersRead);
                sw.Stop();

                if (response.IsSuccessStatusCode)
                {
                    return new SpeedTestResult(station, resolvedUrl, sw.Elapsed.TotalMilliseconds, true, string.Empty);
                }
                else
                {
                    return new SpeedTestResult(station, resolvedUrl, 0, false, $"HTTP {(int)response.StatusCode}");
                }
            }
            catch (TaskCanceledException)
            {
                return new SpeedTestResult(station, resolvedUrl, 0, false, "超时");
            }
            catch (Exception ex)
            {
                return new SpeedTestResult(station, resolvedUrl, 0, false, ex.Message);
            }
        }
    }
}
