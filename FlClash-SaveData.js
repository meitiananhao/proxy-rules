// FlClash (Android) 覆写脚本 - 低倍率优先 + 4x 专线自动回退 + 防断流方案 (2026-12-18 节点重构版)
// 远程订阅地址：https://raw.githubusercontent.com/meitiananhao/proxy-rules/main/FlClash-SaveData.js
// 特点：
// 1. 订阅每次自动更新都会自动执行，不覆盖 FlClash 原生 Android VPN/TUN
// 2. 🇸🇬 新加坡 (低倍→4x) / 🇺🇸 美国 (低倍→4x)：按 1x → 0.5x → 4x 专线顺序 fallback，低倍率可用优先省流，全挂自动切 4x 不断网，恢复后自动切回
// 3. ⚡ 省流优先 (0.5x→4x)：流媒体（YouTube/Netflix/Spotify/Twitch/Vimeo）按 0.5x → 1x → 4x 严格优先级回退
// 4. 保留手选分组与 🌐 其他地区 (4x)，命名如实标注倍率
// 5. 关闭 IPv6 + DNSPod 解析节点 + 屏蔽流媒体 QUIC + 去广告 + 校园网/政务网银/常见国产大流量 App 透明直连

function main(config) {
  if (!config || typeof config !== "object") {
    return config;
  }

  // 0. 透明直连清单（校园网 / 学术库 / 政务网银 / 镇江公交 — 做到如同未开代理）
  const TRANSPARENT_DIRECT_DOMAINS = [
    "just.edu.cn",
    "edu.cn",
    "cnki.net",
    "wanfangdata.com.cn",
    "chaoxing.com",
    "cqvip.com",
    "chsi.com.cn",
    "xueyinonline.com",
    "gov.cn",
    "12306.cn",
    "icbc.com.cn",
    "ccb.com",
    "abchina.com",
    "boc.cn",
    "bankcomm.com",
    "cmbchina.com",
    "unionpay.com",
    "95516.com",
    "longyixing.cn",
  ];
  const transparentPlus = TRANSPARENT_DIRECT_DOMAINS.map((d) => `+.${d}`);
  const transparentDnsPolicy = Object.fromEntries(
    transparentPlus.map((pattern) => [
      pattern,
      ["system", "https://doh.pub/dns-query", "119.29.29.29"],
    ])
  );
  const transparentDirectRules = [
    // Tailscale 与内网网段绝对置顶放行
    "DOMAIN-SUFFIX,ts.net,DIRECT",
    "IP-CIDR,100.64.0.0/10,DIRECT,no-resolve",
    "IP-CIDR,10.0.0.0/8,DIRECT,no-resolve",
    "IP-CIDR,172.16.0.0/12,DIRECT,no-resolve",
    "IP-CIDR,192.168.0.0/16,DIRECT,no-resolve",
    "IP-CIDR,121.40.11.192/32,DIRECT,no-resolve",
    ...TRANSPARENT_DIRECT_DOMAINS.map((d) => `DOMAIN-SUFFIX,${d},DIRECT`),
  ];

  // 1. 底层省电与长连接防断流参数（不改动 tun，由 FlClash Android 原生接管）
  config["log-level"] = "warning";
  config["ipv6"] = false;
  config["tcp-concurrent"] = false;
  config["keep-alive-idle"] = 15;
  config["keep-alive-interval"] = 15;
  config["geodata-mode"] = true;
  config["geo-auto-update"] = true;
  config["geo-update-interval"] = 168; // 每 7 天自动更新 Geo 数据库
  config["profile"] = Object.assign({}, config["profile"] || {}, {
    "store-selected": true,
    "store-fake-ip": true,
  });

  // 2. 开启 Sniffer 域名嗅探（防浏览器 DoH 或纯 IP 请求绕过国内直连与去广告）
  config["sniffer"] = {
    enable: true,
    "force-dns-mapping": true,
    "parse-pure-ip": true,
    "override-destination": true,
    sniff: {
      HTTP: {
        ports: [80, "8080-8880"],
        "override-destination": true,
      },
      TLS: {
        ports: [443, 8443],
      },
      QUIC: {
        ports: [443, 8443],
      },
    },
    "skip-domain": [
      "Mijia Cloud",
      "+.push.apple.com",
      ...transparentPlus,
    ],
  };

  // 3. DNS 优化（关闭 IPv6 + 国内外分离 + DNSPod 解析节点）
  config["dns"] = {
    enable: true,
    ipv6: false,
    "enhanced-mode": "fake-ip",
    "fake-ip-range": "198.18.0.1/16",
    "fake-ip-filter-mode": "blacklist",
    "fake-ip-filter": [
      "*.lan",
      "*.local",
      "*.arpa",
      "time.*.com",
      "ntp.*.com",
      "+.stun.*.*",
      "+.stun.*.*.*",
      "+.stun.*.*.*.*",
      "+.market.xiaomi.com",
      "localhost.ptlogin2.qq.com",
      "*.msftncsi.com",
      "www.msftconnecttest.com",
      "geosite:private",
      "*.ts.net",
      ...transparentPlus,
      "geosite:cn",
    ],
    "use-hosts": true,
    "respect-rules": true,
    "default-nameserver": [
      "119.29.29.29",
      "223.5.5.5",
    ],
    "proxy-server-nameserver": [
      "https://doh.pub/dns-query",
      "https://1.12.12.12/dns-query",
    ],
    "direct-nameserver": [
      "https://doh.pub/dns-query",
      "https://223.5.5.5/dns-query",
    ],
    "nameserver-policy": {
      ...transparentDnsPolicy,
      "geosite:cn,private": [
        "https://223.5.5.5/dns-query",
        "https://doh.pub/dns-query",
      ],
    },
    nameserver: [
      "https://1.1.1.1/dns-query",
      "https://dns.google/dns-query",
    ],
  };

  // 4. 重构策略组（低倍率优先 + 4x 专线自动故障转移，低倍率恢复后 10 分钟内自动切回）
  const allProxies = Array.isArray(config.proxies)
    ? config.proxies.map((p) => p && p.name).filter(Boolean)
    : [];

  const isInfo = (n) => /官网|剩余流量|距离下次重置|到期|套餐/i.test(n);
  const isSG = (n) => /新加坡|\bSG\b/i.test(n) && !isInfo(n);
  const isUS = (n) => /美国|\bUS\b/i.test(n) && !isInfo(n);
  const isHalf = (n) => /x0\.5/i.test(n);
  const isHigh = (n) => /x[2-9]|x\d{2,}/i.test(n);
  const uniq = (arr) => [...new Set(arr)];
  const nonEmpty = (arr, fallback) => (arr.length > 0 ? arr : fallback);

  const anyUsable = nonEmpty(
    allProxies.filter((n) => !isInfo(n)),
    ["DIRECT"]
  );

  const sgAll = allProxies.filter(isSG);
  const usAll = allProxies.filter(isUS);
  const sgHalf = sgAll.filter(isHalf);
  const usHalf = usAll.filter(isHalf);
  const sg1x = sgAll.filter((n) => !isHalf(n) && !isHigh(n));
  const us1x = usAll.filter((n) => !isHalf(n) && !isHigh(n));
  const sgHigh = sgAll.filter(isHigh);
  const usHigh = usAll.filter(isHigh);
  const otherRegions = allProxies.filter((n) => !isSG(n) && !isUS(n) && !isInfo(n));

  // 严格按低倍率在前、4x 专线在后的顺序构造 fallback 队列
  const sgLowToHigh = uniq([...sg1x, ...sgHalf, ...sgHigh]);
  const usLowToHigh = uniq([...us1x, ...usHalf, ...usHigh]);
  const saverLowToHigh = uniq([
    ...sgHalf,
    ...usHalf,
    ...sg1x,
    ...us1x,
    ...sgHigh,
    ...usHigh,
  ]);

  const MAIN_GROUP = "🚀 节点选择";
  const AI_GROUP = "🤖 AI 专用";
  const MEDIA_GROUP = "🎬 流媒体";
  const SG_AUTO_GROUP = "🇸🇬 新加坡 (低倍→4x)";
  const US_AUTO_GROUP = "🇺🇸 美国 (低倍→4x)";
  const SAVER_GROUP = "⚡ 省流优先 (0.5x→4x)";
  const SG_MANUAL_GROUP = "🇸🇬 新加坡 (手选)";
  const US_MANUAL_GROUP = "🇺🇸 美国 (手选)";
  const OTHER_GROUP = "🌐 其他地区";

  const oldGroupNames = new Set(
    Array.isArray(config["proxy-groups"])
      ? config["proxy-groups"].map((g) => g && g.name).filter(Boolean)
      : []
  );

  const testUrl = "http://www.gstatic.com/generate_204";

  config["proxy-groups"] = [
    {
      name: MAIN_GROUP,
      type: "select",
      proxies: [
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SAVER_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        OTHER_GROUP,
        "DIRECT",
      ],
    },
    {
      name: AI_GROUP,
      type: "select",
      proxies: [
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        OTHER_GROUP,
        MAIN_GROUP,
      ],
    },
    {
      name: MEDIA_GROUP,
      type: "select",
      proxies: [
        SAVER_GROUP,
        SG_AUTO_GROUP,
        US_AUTO_GROUP,
        SG_MANUAL_GROUP,
        US_MANUAL_GROUP,
        OTHER_GROUP,
      ],
    },
    {
      // 故障转移：低倍率优先，全挂时自动回退 4x 专线；每 10 分钟复测，低倍率恢复自动切回
      name: SG_AUTO_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(sgLowToHigh, anyUsable),
    },
    {
      name: US_AUTO_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(usLowToHigh, anyUsable),
    },
    {
      // 省流严格优先级：0.5x → 1x → 4x，不因 4x 延迟更低而误切走 0.5x
      name: SAVER_GROUP,
      type: "fallback",
      url: testUrl,
      interval: 600,
      lazy: true,
      proxies: nonEmpty(saverLowToHigh, anyUsable),
    },
    {
      name: SG_MANUAL_GROUP,
      type: "select",
      proxies: nonEmpty(sgAll, anyUsable),
    },
    {
      name: US_MANUAL_GROUP,
      type: "select",
      proxies: nonEmpty(usAll, anyUsable),
    },
    {
      name: OTHER_GROUP,
      type: "select",
      proxies: nonEmpty(otherRegions, anyUsable),
    },
  ];

  // 5. 分流规则（针对 Android 适配）
  const prependRules = [
    ...transparentDirectRules,
    // DoH 服务器直连，防止 DNS 循环
    "DOMAIN,dns.alidns.com,DIRECT",
    "DOMAIN,doh.pub,DIRECT",

    // 屏蔽 YouTube / Google 的 QUIC (UDP 443)，回退 TCP 省流更稳
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,youtube)),REJECT",
    "AND,((NETWORK,UDP),(DST-PORT,443),(GEOSITE,google)),REJECT",

    // 屏蔽广告与遥测埋点
    "GEOSITE,category-ads-all,REJECT",

    // Android 常见大流量国产 App / 网盘 / 下载器按包名直连（双重保险）
    "PROCESS-NAME,com.baidu.netdisk,DIRECT",
    "PROCESS-NAME,com.alicloud.databox,DIRECT",
    "PROCESS-NAME,com.quark.browser,DIRECT",
    "PROCESS-NAME,com.xunlei.downloadprovider,DIRECT",
    "PROCESS-NAME,com.microsoft.skydrive,DIRECT",
    "PROCESS-NAME,tv.danmaku.bili,DIRECT",
    "PROCESS-NAME,com.ss.android.ugc.aweme,DIRECT",
    "PROCESS-NAME,com.xingin.xhs,DIRECT",
    "PROCESS-NAME,com.smile.gifmaker,DIRECT",

    // 局域网、OneDrive、国内下载与微软/Steam 国内 CDN 直连
    "GEOSITE,private,DIRECT",
    "GEOIP,private,DIRECT,no-resolve",
    "GEOSITE,apple,DIRECT",
    "GEOSITE,onedrive,DIRECT",
    "DOMAIN-KEYWORD,onedrive,DIRECT",
    "GEOSITE,steam@cn,DIRECT",
    "GEOSITE,microsoft@cn,DIRECT",

    // YouTube 与 Google 必须同出口，避免 0.5x 节点触发 google.com/sorry 时出现 IP1 ≠ IP2 死锁
    `GEOSITE,youtube,${MAIN_GROUP}`,
    // 其余流媒体自动分流到省流优先组（0.5x → 1x → 4x 兜底）
    `GEOSITE,netflix,${MEDIA_GROUP}`,
    `GEOSITE,spotify,${MEDIA_GROUP}`,
    `GEOSITE,twitch,${MEDIA_GROUP}`,
    `DOMAIN-SUFFIX,vimeo.com,${MEDIA_GROUP}`,

    // IP/隐私检测站强制走主代理，避免被 GeoSite:cn 误判直连
    `DOMAIN-SUFFIX,browserleaks.com,${MAIN_GROUP}`,
    `DOMAIN-SUFFIX,ipleak.net,${MAIN_GROUP}`,
    `DOMAIN-SUFFIX,whoer.net,${MAIN_GROUP}`,

    // AI 与 Google APIs 统一走 AI 专用组（默认新加坡低倍→4x，可单独一键切美国）
    `GEOSITE,openai,${AI_GROUP}`,
    `GEOSITE,anthropic,${AI_GROUP}`,
    `GEOSITE,google-gemini,${AI_GROUP}`,
    `DOMAIN-SUFFIX,googleapis.com,${AI_GROUP}`,
    `DOMAIN-SUFFIX,aistudio.google.com,${AI_GROUP}`,
    `DOMAIN-SUFFIX,gemini.google.com,${AI_GROUP}`,
    `DOMAIN-SUFFIX,claude.ai,${AI_GROUP}`,
    `DOMAIN-SUFFIX,chatgpt.com,${AI_GROUP}`,
    `DOMAIN-SUFFIX,perplexity.ai,${AI_GROUP}`,
  ];

  // 移除订阅中强行把 OneDrive / Apple 指去代理的旧规则及 198.18 脏规则，并迁移旧策略组名
  const shouldDropRule = (rule) =>
    /^(DOMAIN-KEYWORD,onedrive|DOMAIN,onedrive\.live\.com|DOMAIN-SUFFIX,(apps|itunes|blobstore)\.apple\.com|IP-CIDR,198\.18\.0\.0\/16),/i.test(
      rule
    );

  const rewriteTarget = (rule) => {
    const parts = rule.split(",");
    if (parts.length >= 2) {
      let targetIdx = parts.length - 1;
      if (parts[targetIdx].trim() === "no-resolve" && parts.length >= 3) {
        targetIdx = parts.length - 2;
      }
      if (oldGroupNames.has(parts[targetIdx])) {
        parts[targetIdx] = MAIN_GROUP;
      }
      return parts.join(",");
    }
    return rule;
  };

  const cleanedExisting = (Array.isArray(config.rules) ? config.rules : [])
    .filter((r) => typeof r === "string" && !shouldDropRule(r))
    .map(rewriteTarget);

  // 在 GEOIP,CN / MATCH 之前补入 GEOSITE,cn,DIRECT
  const hasGeositeCn = cleanedExisting.some((r) => /^GEOSITE,cn,DIRECT/i.test(r));
  if (!hasGeositeCn) {
    const insertIdx = cleanedExisting.findIndex((r) => /^(GEOIP,CN|MATCH),/i.test(r));
    if (insertIdx !== -1) {
      cleanedExisting.splice(insertIdx, 0, "GEOSITE,cn,DIRECT");
    } else {
      cleanedExisting.push("GEOSITE,cn,DIRECT");
    }
  }

  config.rules = [...prependRules, ...cleanedExisting];

  return config;
}
