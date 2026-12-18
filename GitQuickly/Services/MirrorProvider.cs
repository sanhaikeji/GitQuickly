using GitQuickly.Models;
using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Text.Json;
using System.Text.RegularExpressions;

namespace GitQuickly.Services
{
    public static class MirrorProvider
    {
        private static readonly List<MirrorStation> _builtIn = new()
        {
            new("GH-Proxy", "https://gh-proxy.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("GH-Proxy Org", "https://gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("Edgeone GH-Proxy", "https://edgeone.gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("Axisnow GH-Proxy", "https://axisnow.gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("V6 GH-Proxy", "https://v6.gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("CDN GH-Proxy", "https://cdn.gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("V4 GH-Proxy", "https://v4.gh-proxy.org/", "{prefix}{url}") { IsBuiltIn = true },
            new("Edgeone GH-Proxy (com)", "https://edgeone.gh-proxy.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("CDN GH-Proxy (com)", "https://cdn.gh-proxy.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("HK GH-Proxy", "https://hk.gh-proxy.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("V6 GH-Proxy (com)", "https://v6.gh-proxy.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("GHProxy imciel", "https://ghproxy.imciel.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("FastGit", "https://fastgit.cc/", "{prefix}{url}") { IsBuiltIn = true },
            new("GHProxy Link", "https://ghproxy.link/", "{prefix}{url}") { IsBuiltIn = true },
            new("GitHub Ednovas", "https://github.ednovas.xyz/", "{prefix}{url}") { IsBuiltIn = true },
            new("TVV Mirror", "https://tvv.tw/", "{prefix}{url}") { IsBuiltIn = true },
            new("GH Monlor", "https://gh.monlor.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("GHProxy xzhouqd", "https://ghproxy.xzhouqd.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("Proxy Baguoyuyan", "https://proxy.baguoyuyan.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("Sina Dev", "https://sina.dev/", "{prefix}{url}") { IsBuiltIn = true },
            new("kdns GH", "https://xsadwsd.kdns.fr/", "{prefix}{url}") { IsBuiltIn = true },
            new("Git 820828", "https://git.820828.xyz/", "{prefix}{url}") { IsBuiltIn = true },
            new("Hub Ddayh", "https://hub.ddayh.com/", "{prefix}{url}") { IsBuiltIn = true },
            new("GHProxy (net)", "https://ghproxy.net/", "{prefix}{url}") { IsBuiltIn = true },
            new("GitProxy API", "https://api.gitproxy.dev/", "{prefix}{path}") { IsBuiltIn = true },
            new("GitHub Akams", "https://github.akams.cn/", "{prefix}{url}") { IsBuiltIn = true },
            new("HomeBoyC GHProxy", "https://ghproxy.homeboyc.cn/", "{prefix}{url}") { IsBuiltIn = true },
            new("Moeyy GH-Proxy", "https://ghproxy.moeyy.cn/", "{prefix}{url}") { IsBuiltIn = true },
        };

        public static List<MirrorStation> GetBuiltInStations() => _builtIn
            .Select(s => new MirrorStation(s.Name, s.UrlPrefix, s.Format) { IsBuiltIn = true, Enabled = true })
            .ToList();

        public static string BuildMirrorUrl(MirrorStation station, string originalUrl)
        {
            if (station == null) return originalUrl;

            string prefix = station.UrlPrefix;
            string format = station.Format;

            return format switch
            {
                "{prefix}{path}" => prefix + originalUrl.Replace("https://", "").Replace("http://", ""),
                _ => prefix + originalUrl
            };
        }

        public static string ExtractFileName(string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return "download";
            var clean = url.Split('?')[0];
            var name = Path.GetFileName(clean);
            return string.IsNullOrWhiteSpace(name) ? "download" : name;
        }

        public static bool IsGitHubUrl(string url)
        {
            if (string.IsNullOrWhiteSpace(url)) return false;
            var lower = url.ToLowerInvariant();
            return lower.Contains("github.com")
                || lower.Contains("raw.githubusercontent.com")
                || lower.Contains("gist.github.com")
                || lower.Contains("gist.githubusercontent.com");
        }

        /// <summary>
        /// 将 GitHub 仓库页 / .git 链接转为 codeload 分支 ZIP（供 HTTP 多线程下载，等同「下源码包」）。
        /// </summary>
        public static bool TryResolveGitHubArchiveUrl(string url, out string archiveUrl, string defaultBranch = "main")
        {
            archiveUrl = string.Empty;
            if (string.IsNullOrWhiteSpace(url)) return false;

            var trimmed = url.Trim().TrimEnd('/');
            trimmed = Regex.Replace(trimmed, @"\.git$", "", RegexOptions.IgnoreCase);

            var treeMatch = Regex.Match(
                trimmed,
                @"^https?://github\.com/(?<owner>[^/]+)/(?<repo>[^/]+)(?:/tree/(?<branch>[^/]+))?$",
                RegexOptions.IgnoreCase);
            if (treeMatch.Success)
            {
                var owner = treeMatch.Groups["owner"].Value;
                var repo = treeMatch.Groups["repo"].Value;
                var branch = treeMatch.Groups["branch"].Success ? treeMatch.Groups["branch"].Value : defaultBranch;
                archiveUrl = $"https://codeload.github.com/{owner}/{repo}/zip/refs/heads/{branch}";
                return true;
            }

            if (trimmed.Contains("codeload.github.com", StringComparison.OrdinalIgnoreCase))
            {
                archiveUrl = trimmed;
                return true;
            }

            return false;
        }

        public static string NormalizeDownloadUrl(string url, string defaultBranch = "main")
        {
            if (TryResolveGitHubArchiveUrl(url, out var archiveUrl, defaultBranch))
                return archiveUrl;
            return url;
        }
    }
}
