---
title: '给21块钱的随身WiFi刷 Debian 12:最小最便宜的linux迷你电脑'
description: '花 21 块钱淘了一根迅优 XUNYOU 4G 随身 Wi-Fi（安卓读作 UFI103S_V02_XY_YKM_DE_230327，PCB 背面丝印 UFI103S_V03），按“是什么 → 买来目的是什么、能做什么 → 怎么做（准备与把关） → 这个过程中怎么做的 → 最后刷完 → 过程中和刷完可能出现的问题”完整记录：先看硬件实物，说清为什么要花 21 块把它刷成最小最便宜的 ARM64 Linux 迷你主机及适用场景；再做 LBA 对齐、PhoneFeatures.odex GPIO 0–3 保卡槽把关、只拉黑 qcserial 保住 ESP32 串口与 8.76 GiB 空间测算；接着完成 adb 抓 20 份快照、9008 备份 4G 全盘与 19 分区、借 Windows NTFS 离线组包并用 debugfs 审计、全盘写盘与整盘 cmp 回读；最后用板载 eSIM 无卡测通基带锁回实体卡槽、清理只留 Linux 本地备份，解决“一插上棒子就断网咋回事”（固定棒子 linux-usb-gadget MAC 并补全宿主机 IPv4/IPv6 防抢网关与 DNS），并补充无卡停热点连宿舍 2.4G Wi-Fi 联网与实测，以及 Ubuntu“USB 以太网”开关含义、防抢网验证和 USB/Wi-Fi 两条 SSH 链路区别。'
pubDate: '2026-11-28T14:59:44+08:00'
updatedDate: '2026-12-01T23:20:35+08:00'
heroImage: '../../assets/ufi103s-teardown-pcb-v03-edl-button.jpg'
category: '开发'
type: 'ai-organized'
---

# 给21块钱的随身WiFi刷 Debian 12:最小最便宜的linux迷你电脑

> **核心背景**：花 21 块钱买了根 `XUNYOU迅优` 4G 随身 Wi-Fi，从出厂 Android `4.4.4`（`UFI103S_V02_XY_YKM_DE_230327`，基带 `UFI103_CT 20220801`，SK Hynix `H4G2a` `512 MB RAM + 4 GB eMMC`）刷成 `Debian GNU/Linux 12 (bookworm)`（内核 `6.4.0-rc4-jsbsbxjxh66-compile+` `aarch64`）。宿主机是双系统 Ubuntu（`/` `/dev/nvme0n1p4` `98G` 当时剩 `9.6G–13.4G`，同机配着 ESP32 规则 `/etc/udev/rules.d/99-esp32.rules`；隔壁 Windows `/dev/nvme0n1p3` `840G` 剩 `335G`）。
>
> **本文结构**：一、是什么 → 二、买来目的是什么、能做什么 → 三、怎么做（刷之前的准备与把关）→ 四、这个过程中怎么做的 → 五、最后刷完（验收、收尾与照抄清单）→ 六、过程中和刷完可能出现的问题（Q1–Q13）→ 七、命令速查 → 八、一句话总结。

## 💡 速览

| | 内容 |
| --- | --- |
| 是什么 | 21 块钱的 `UFI103S`（固件 `V02` / 主板丝印 `V03`），高通骁龙 410 `MSM8916`，`512 MB RAM + 4 GB eMMC` |
| 买来能做什么 | 最小最便宜的 64 位 ARM Linux 迷你主机：免屏幕插电即通 SSH（`192.168.68.1:22`），自带 Wi-Fi、4G 基带、`2.3G` 可用盘，可当便携 Linux 终端、轻量定时脚本机、4G CPE 或备用短信接收网关 |
| 怎么做（准备） | 核对原机 LBA、反汇编 `PhoneFeatures.odex` 保住 SIM 卡槽 GPIO、只拉黑 `qcserial` 保 ESP32、借 Windows 凑 `8.76 GiB` 空间 |
| 过程与最后刷完 | `adb` 抓 20 份快照 → 拆壳按 9008 备全盘 → `debugfs` 审计 `rootfs` → 9008 写回 `cmp` 通过 → 无卡测通基带锁实体卡槽 → 收尾留 `4.0G` 本地备份 |
| 可能出现的问题 | 9008 不亮灯正常；“8G”是双倍组包回读空间非下载体积；固定棒子 `linux-usb-gadget` MAC + 宿主机防抢网关/DNS 防断网；无卡停热点改连 2.4G Wi-Fi（`wcn36xx` 不认 5G）及 USB/Wi-Fi 两条 SSH 入口差异 |

---

## 一、是什么

### 1.1 外观、包装与拆壳后的真实硬件

这根东西是 21 块钱买来的贴牌 `XUNYOU迅优` 4G 随身 Wi-Fi：包装盒写着 `TD-LTE 无线数据终端 智能随身WiFi`，白色外壳印着 `WiFi Dongle`，左边留了 Wi-Fi 和 4G 信号灯窗口。

![XUNYOU 迅优随身 Wi-Fi 零售包装盒](../../assets/ufi103s-xunyou-retail-box.jpg)

![未拆壳前的白色 WiFi Dongle 外观](../../assets/ufi103s-dongle-shell-front.jpg)

买这种便宜棒子前最关键的是先看芯片是不是正统高通——如果是 ASR 或中兴微芯片，基本没法上主线 Debian。插电脑先用免安装 `adb`（`~/workspace/tool/platform-tools/adb` `1.0.41 / 37.0.1`）做了一轮只读检测，USB 识别为 `05c6:9091`（串号 `34161130`），确认里面确实是 **高通骁龙 410（MSM8916）**。

拧开螺丝拆开塑料壳之后，正反两面长这样：

![拆壳后的 PCB 屏蔽罩面与原机标签贴纸](../../assets/ufi103s-teardown-shield-imei-label.jpg)

![主板背面实拍：UFI103S_V03 丝印、测试点、SIM 卡槽与右上角 9008 微动按键](../../assets/ufi103s-teardown-pcb-v03-edl-button.jpg)

拆开之后直接对上了三件硬件事实：
1. **主板丝印比固件版本号高一小版**：Android `getprop` 写 `UFI103S_V02_XY_YKM_DE_230327`，主板背面绿油丝印实际刻着 **`UFI103S_V03`**。
2. **标签身份与机内一致**：屏蔽罩侧贴纸写着 `XY 50FD58B19C`、`5CA00092A3FF`、`862144066308795`、`SN1: 82122315630749`，和 `adb` 从 `AIUFi.log` 读出来的 MAC、IMEI、SN1 一字不差。
3. **9008 按钮藏在壳里**：SIM 卡槽右上角那颗白色轻触开关没有做外壳开孔，**必须拆壳才能按到**。

### 1.2 硬件规格前后对照

| 维度 | 原厂 Android 4.4.4 实测底子 | 刷完 Debian 12 后的硬件状态 |
| --- | --- | --- |
| SoC / 架构 | 高通 `MSM8916`（`soc_id=206`，4 核 Cortex-A53，32 位 `armv7l`） | 同颗 `MSM8916`，运行 64 位 `aarch64` |
| 系统与内核 | Android `4.4.4`（`KTU84P`），Linux `3.10.28` | `Debian GNU/Linux 12 (bookworm)`，`6.4.0-rc4-jsbsbxjxh66-compile+` |
| 内存与闪存 | `MemTotal: 402316 kB` + `192 MiB zram0`；SK Hynix `H4G2a` `4 GB eMMC`（`7,634,944` 扇区 = **`3,909,091,328` 字节**） | RAM `372 MB` + `swap 186 MB`；`/` `/dev/mmcblk0p14` 自动扩为 `3.3G`（已用 `879M`，可用 `2.3G`） |
| USB 与网络 | `05c6:9091`（Diag + Serial + `qmi_wwan` + ADB） | `18d1:d001`：USB RNDIS 网卡（`192.168.68.1/24`）+ SSH（22 端口）+ ADB（`0123456789`）+ `wlan0` 热点（`10.42.0.1/24`，SSID `WIFI`） |
| 基带与 SIM | `UFI103_CT 20220801`，默认启用内置电信 eSIM（`ESIM_SEL = on`） | 同基带，IMEI 保留 `862144066308795`，开机默认锁定**外插实体 SIM 卡槽（`sim:sel = 1`）** |

---

## 二、买来目的是什么、能做什么

### 2.1 买来目的是什么：最小最便宜的 64 位 Linux 迷你电脑

花 21 块钱买这根棒子，**不是为了把它当普通插卡上网棒用**，而是看中它极其离谱的性价比：
- 它把**四核 Cortex-A53（`MSM8916` `aarch64`）、512 MB 内存、4 GB 板载 eMMC（免买 SD 卡）、USB 供电+虚拟网卡、板载 Wi-Fi、外插 4G SIM 卡槽与基带**全塞进了 U 盘大小的一块小板子里；
- 相比动辄一两百元的树莓派 / 香橙派，还要另配供电、读卡器、TF 卡和无线模块，这东西插上任何一个 USB 口（电脑、充电头、充电宝、路由器 USB 口）就直接通电开机，是一台真正的“最小最便宜的 Linux 迷你电脑”。
- 原厂带的 Android 4.4.4 被厂商改得面目全非（只开放网页后台和受限应用，还内置了电信切卡管控），刷成纯正 `Debian 12` 之后，才能拿到完整 `root`、标准 `systemd`、`apt` 软件源和干净的 6.4 内核网络栈。

### 2.2 刷完之后具体能做什么（结合实机资源边界）

结合这次实机验证出来的接口与资源额度（RAM `372 MB` + `swap 186 MB`、根分区剩余 `2.3G`、USB RNDIS + `wlan0` + `/dev/wwan0qmi0`/`wwan0at0`），它适合跑和能做的事、以及做不了的事如下：

| 玩法方向 | 依赖的本机硬件 / 接口 | 适合做的具体事情与注意事项 |
| --- | --- | --- |
| 随身零外设 Linux 服务器 / 实验机 | USB 接口（插电脑 `192.168.68.1:22` SSH）或充电头供电连 `wlan0` | 跑轻量 Python/Go 脚本、内网定时任务、Git 私有同步、网络抓包/探针、学习 ARM64 Linux 与驱动调试 |
| 开源 4G Wi-Fi / USB 共享热点 | `ModemManager`（`wwan0`）+ `wlan0` AP + `usb0` RNDIS | 插入有效实体 SIM 卡即可做开源可控的 4G 随身路由或给台式机做 USB 备用网口（需注意 3.1 的切卡把关与 Q6 的网卡网关放行切换） |
| 轻量个人短信接收 / 通知网关 | `wwan0at0` AT 口 + `/dev/wwan0qmi0` + Wi-Fi 联网 | 配合实体 SIM 卡收发短信并走 Webhook 转发到电脑或手机（`POSTMORTEM.md` 实测中国移动短信正常，中国电信受 VoLTE/CS 影响未必能收短信） |
| **物理上限（做不了什么）** | `372 MB` 可用内存 + `2.3G` 磁盘 | 不适合跑桌面 GUI、浏览器、大型 Java/Node 编译或内存大户服务；2.3G 磁盘装轻量命令行套件绰绰有余，不宜往里塞大模型或海量镜像 |

---

## 三、怎么做（刷之前的准备与把关）

正式往 eMMC 写东西之前，我先定好两道原则：做好完整原厂备份、别把原有的“插卡功能”刷废。对应动手前先把三项准备工作做透。

### 3.1 准备一：核对 LBA 分区表，并反汇编把关 SIM 多路引脚

为什么很多随身 Wi-Fi 刷完 Debian 后卡槽会彻底失灵？刷之前我把原厂底层先查了两遍：

1. **LBA 分区扇区表 100% 对齐**：从运行态 `/sys/block/mmcblk0/mmcblk0p*/{uevent,start,size}` 导出的 `modem`（`131072–262143`）、`sbl1`（`262144–263167`）、`aboot`（`264192–266239`）、`modemst1`（`276480–279551`）、`modemst2`（`279552–282623`）、`fsc`（`284672–284673`）、`fsg`（`393280–396351`）、`boot`（`396384–429151`）、`persist`（`2067552–2133087`）起止扇区，与 `maomomo-eth/ufi103s-debian` 的 `assemble_emmc.py` 中 `STOCK_PARTITIONS` **逐扇区一致**。
2. **反汇编 `PhoneFeatures.odex` 与比对 DTB 设备树**：提取原机 `/system/app/PhoneFeatures.odex`（`SimDetector$SimSwitchThread.run()` 与 `CheckNullIccidThread.run()`，第 9130–9574 行）与 `/proc/device-tree/soc/gpio-leds`、`/sys/kernel/debug/gpio`，对照 `boot-debian12-6.4-ufix0x.img` 内嵌 DTB 得出 4 颗引脚真值表：

| MSM8916 GPIO | 原厂节点（出厂状态） | Debian 6.4 DTB 节点（默认状态） | 硬件角色 |
| --- | --- | --- | --- |
| `GPIO 0`（`gpio-902`） | `ESIM_SEL`（`on` / `out hi`） | `sim:sel2`（`off`） | 内置 eSIM 1 |
| `GPIO 1`（`gpio-903`） | `SIM_EN`（`off` / `out lo`） | `sim:en`（`off`） | 切卡使能脉冲脚（拉高 `500 ms` 后延时 `300 ms` 拉低） |
| `GPIO 2`（`gpio-904`） | `SIM_SEL`（`off` / `out lo`） | `sim:sel`（`on`） | **外插实体 SIM 卡槽** |
| `GPIO 3`（`gpio-905`） | `ESIM2_SEL`（`off` / `out lo`） | `sim:en2`（`off`） | 内置 eSIM 2 |

社区以前弄废插卡的坑（见 `tools/ufi103s-debian/docs/POSTMORTEM.md`）：旧版 `/usr/sbin/openstick-sim-changer.sh` 先把四路全关成 `0`，再用前缀匹配 `grep -e "^$1"` 找 `sim:sel`，结果同时命中 `sim:sel` 和 `sim:sel2`，换行路径报错退出导致**4 路引脚全停在 0（断卡）**。`v2.2.0` 已改为整行匹配 `grep -F -x -- "$1" | head -n 1`；同时 Linux 下基带用的是 `/lib/firmware/modem.*` 共 22 个文件（不是 Android 的 `modem.bin`），并且必须写回本机自己的 `fsc`/`fsg`/`modemst1`/`modemst2` 校准分区。

### 3.2 准备二：建立隔离工作区与 9008 驱动（避开误伤 ESP32）

把全部工具与备份隔离开在 `~/workspace/ufi103s-debian/`，不往 `~` 或 `/tmp` 乱放：
- 克隆 `maomomo-eth/ufi103s-debian` 与 `bkerler/edl`；
- 对 `bkerler/Loaders` 用 `sparse-checkout` 只拉 `qualcomm/` 目录下 MSM8916 Firehose loaders；
- 在工作区内建立 `tools/edl-venv` 和 `tools/edl-run` 包装脚本，安装隔离版 `uv 0.13.10`（`tools/uv-pkg/` + `tools/bin/uv`）和系统包 `ripgrep 15.1.0`；
- 下载解压 `release/ufi103s-debian-v2.2.0-base` 并确认 `SHA256SUMS` 8 项 `OK`。

宿主机配置 9008 权限时有个大坑：Ubuntu 内核见到 `05c6:9008` 会自动绑定 `qcserial` 生成 `/dev/ttyUSB0`，走串口跑 `edl` 在 Sahara 握手后会 `Timed out`。必须卸掉 `qcserial` 并配上 `51-edl.rules` 让 `edl` 走 `libusb`。同时因为我这台电脑还留着 ESP32 开发板的 `/etc/udev/rules.d/99-esp32.rules`，**不能照搬 `tools/edl/Drivers/blacklist-qcserial.conf`（它连带拉黑了 `cdc_acm`）**，只写入一行 `blacklist qcserial`：

```bash
sudo cp ~/workspace/ufi103s-debian/tools/edl/Drivers/51-edl.rules /etc/udev/rules.d/51-edl.rules
echo 'blacklist qcserial' | sudo tee /etc/modprobe.d/blacklist-qcserial.conf >/dev/null
sudo modprobe -r qcserial
sudo udevadm control --reload-rules && sudo udevadm trigger --subsystem-match=usb
```

### 3.3 准备三：核清 8.76 GiB 临时空间与选定 Debian 12

当时 Ubuntu 根分区 `/dev/nvme0n1p4` 做完原盘备份只剩 `9.6G`（`10,295,320,576` 字节）。虽然实际联网下载不到 `840 MiB`（`rootfs` `821.6 MiB` + 基础包 `17 MiB`），但 `flash-edl-full-emmc.sh`（第 164–166 行）为了“写入前组出整盘 + 写入后再整盘回读对比”，强行要求工作目录有 `9,403,629,568` 字节（`8.76 GiB`）空间。所以我借了双系统隔壁空余 `335G` 的 Windows NTFS 分区（`/dev/nvme0n1p3`）当临时组包舞台。

系统版本选择经过实机验证的 **Debian 12（Bookworm）**，不用更新的 Debian 13——`POSTMORTEM.md`（第 10–15 行）记载过作者测试 Debian 13 构建版冷启动后只亮红灯、USB 和 Wi-Fi 全部失联的翻车。

---

## 四、这个过程中怎么做的

### 4.1 第一步：用 `adb` 提取 20 份原厂运行态快照

在还没覆盖任何分区之前，先从原厂 Android 里用 `adb` 抢救性采集全套运行态证据到 `backup/android-live/`：包括 `build.prop`、`getprop.txt`、`partition-lba.txt`、`partition-table.txt`、`by-name.txt`、`dt-gpio-nodes.txt`、`debugfs-gpio.txt`、`AIUFi.log`、`WCNSS_cfg.dat`、`YunKeMao.apk`、`cpeweb.apk`、`PhoneFeatures.apk`/`odex` 及反汇编文本等共 **20 份文件**，全部过完 `sha256sum -c SHA256SUMS`（`OK`）。

### 4.2 第二步：拆壳按 9008 按钮，完成 4G 全盘与 19 分区物理备份

拔掉棒子拆开壳，按住卡槽右上角白色微动按键插入电脑 USB 口进 `05c6:9008`（9008 走芯片 Boot ROM，还没启动 LED 驱动，**完全不亮灯属于正常现象**）。配置完前节 `51-edl.rules` 与 `qcserial` 黑名单后，USB 节点变为 `crw-rw-rw-+`。随即执行 9008 全盘物理备份：

```bash
EDL=~/workspace/ufi103s-debian/tools/edl-run \
  ~/workspace/ufi103s-debian/tools/ufi103s-debian/scripts/backup-full-emmc.sh \
  ~/workspace/ufi103s-debian/backup/edl-raw/bak-862144066308795
```

输出文件落在 `bak-862144066308795/`：`3,909,091,328` 字节整盘镜像 `original-full-emmc.bin`，外加 `partitions/` 下 19 个独立分区镜像（含 `fsc.bin` `1024 B`、`fsg.bin` `1572864 B`、`modemst1.bin` `1572864 B`、`modemst2.bin` `1572864 B`、`persist.bin`、`modem.bin`、`aboot`/`sbl1`/`boot`）。

过程中遇到一个插曲：`gpt/` 子目录是空的。翻查 `tools/edl/edlclient/Library/firehose_client.py` 后发现上游源码注释掉了写 `gpt/*.bin` 的代码，而主备 GPT 头和 CRC 已完整包含在 `original-full-emmc.bin` 首尾扇区中；随后调用 `assemble_emmc.verify_stock()` `PASS`，22 项 `SHA256SUMS` 全部 `OK`。

### 4.3 第三步：挂载 Windows 盘离线组包，并用 `debugfs` 只读审计 `rootfs`

为了防止挂载到未完全关机的 Windows 分区写坏 NTFS，先执行 `mount -t ntfs3 -o ro /dev/nvme0n1p3 /mnt/win` 只读探路确认状态干净，再重新挂载为 `rw`；下载并校验 `rootfs-debian12-usb-wifi-ssh-vocat-mm-wifi.img`（`861,512,128` 字节，SHA-256 `65fa6962951cafd1fc38d886d6e8df714904b61c2443cdfb7c4e436f3c31e2d6`）到 `/mnt/win/ufi103s-work/`。

不直接写棒子，先加 `--prepare-only` 离线拼盘，再用 `/usr/sbin/debugfs` 只读打开 `rootfs.raw.img` 内部审计切卡脚本和基带固件：

```bash
export PATH="$HOME/workspace/ufi103s-debian/tools/bin:$PATH"
~/workspace/ufi103s-debian/tools/ufi103s-debian/scripts/flash-edl-full-emmc.sh \
  --backup-dir ~/workspace/ufi103s-debian/backup/edl-raw/bak-862144066308795 \
  --release-dir ~/workspace/ufi103s-debian/release/ufi103s-debian-v2.2.0-base \
  --rootfs-override /mnt/win/ufi103s-work/rootfs-debian12-usb-wifi-ssh-vocat-mm-wifi.img \
  --rootfs-sha256 65fa6962951cafd1fc38d886d6e8df714904b61c2443cdfb7c4e436f3c31e2d6 \
  --output-dir /mnt/win/ufi103s-work/prepare-862144066308795 \
  --prepare-only
```

审计结果三项全部通过：`debian-v2-full-emmc.bin` 校验为 `97cb12a91f01d01944ff73cd37c09fc4bd9e5fe7d3f515f91b501a02a94c3471`；`/usr/sbin/openstick-sim-changer.sh` 确已修复为 `grep -F -x -- "$1" | head -n 1`；`/lib/firmware` 内的 `mba.mbn` 与 `modem.*` 共 `22` 个文件齐备。

### 4.4 第四步：9008 全盘写入、回填校准并整盘回读 `cmp`

确认门禁无误后，带 `--yes --reset` 执行正式刷写（13:47 启动，14:02 完成）：

```bash
export PATH="$HOME/workspace/ufi103s-debian/tools/bin:$PATH"
export EDL="$HOME/workspace/ufi103s-debian/tools/edl-run"
~/workspace/ufi103s-debian/tools/ufi103s-debian/scripts/flash-edl-full-emmc.sh \
  --backup-dir ~/workspace/ufi103s-debian/backup/edl-raw/bak-862144066308795 \
  --release-dir ~/workspace/ufi103s-debian/release/ufi103s-debian-v2.2.0-base \
  --rootfs-override /mnt/win/ufi103s-work/rootfs-debian12-usb-wifi-ssh-vocat-mm-wifi.img \
  --rootfs-sha256 65fa6962951cafd1fc38d886d6e8df714904b61c2443cdfb7c4e436f3c31e2d6 \
  --output-dir /mnt/win/ufi103s-work/flash-862144066308795 \
  --yes --reset
```

脚本按序完成了：全盘覆盖写盘 → 单独回填并回读核验 `fsc`、`fsg`、`modemst1`、`modemst2` → 把 4G eMMC 整块读回为 `device-readback.bin` 与写入镜像逐字节 `cmp` 比对一致 → 发送 `EDL reset` 复位重启。

---

## 五、最后刷完

### 5.1 开机上线与成品实测

`14:02` 复位之后，裸板插在笔记本 USB 口上直接拉起了 Debian 12：

![刷入 Debian 12 后裸板插上电脑 USB 运行实拍（天线支架已卸下露出 PCB 天线）](../../assets/ufi103s-debian12-bare-pcb-running.jpg)

实机验收各项指标全部上线：
- **系统与空间**：`Debian GNU/Linux 12 (bookworm)`，内核 `6.4.0-rc4-jsbsbxjxh66-compile+`（`aarch64`）；`/` `/dev/mmcblk0p14` 自动扩展至 `3.3G`（已用 `879M`，可用 `2.3G`），内存 `372 MB` + `swap 186 MB`。
- **网络与接入**：USB 枚举为 `18d1:d001`，棒子端 `usb0` 为 `192.168.68.1/24`、SSH 22 端口连通，`wlan0`（`10.42.0.1/24`，SSID `WIFI`）和 ADB（`0123456789`）全部就绪。
- **基带枚举**：刚开机（14:02:57）首次查 `ufi103s-modem-test` 报了一次 `No modems were found`，等 `ModemManager 1.20.4` 跑完几十秒 QMI 探测后再次查询，`Modem/0` 出现并读出本机原 IMEI `862144066308795`。

### 5.2 无实体卡条件下验通 SIM / 基带并锁回实体卡槽

因为手头暂时没有实体 SIM 卡，直接切到**板载 eSIM（`sim:sel2`）**做了一次软件级硬件闭环测试，验证通过后再切回并锁定**外插实体 SIM 卡槽（`sim:sel`）**：

| 阶段 | 执行切换与 GPIO 亮度 | `qmicli --uim-get-card-status` | `mmcli -m any` | 实测意义 |
| --- | --- | --- | --- | --- |
| 1. 临时切板载 eSIM | `SIM_ENABLED=sim:sel2`；`sim:sel2 = 1`，其余三路 `0` | `Slot [1]` `Card state: 'present'`，`Application type: 'usim (2)'`，`Application state: 'ready'` | `equipment id: 862144066308795`、`state: searching`、`power state: on`、`SIM/0 (active: yes)` | 证明 MPSS 固件、`rmtfs`、校准分区、QMI 与 GPIO 切卡链路全部正常 |
| 2. 切回实体卡槽并锁定 | `SIM_ENABLED=sim:sel`；`sim:sel = 1`，其余三路 `0` | `no-atr-received (3)`（空槽预期） | `equipment id: 862144066308795`、`state: failed`、`failed reason: sim-missing` | 引脚恢复外插实体卡槽，与开机服务一致 |

### 5.3 清理临时垃圾与最终留存结果

验收完后清光了 Windows 盘下约 `9 GB` 的临时组包文件 `/mnt/win/ufi103s-work/`、`release/ufi103s-debian-v2.2.0-base.tar.gz`（`17M`）、`~/.cache/pip`、`~/.cache/uv`、`/var/cache/apt/archives/`、`__pycache__`、`/tmp/adb.1000.log` 与 `adb` 后台进程；接着先对工作区里的 `backup/android-live/`（20 项）与 `backup/edl-raw/bak-862144066308795/`（22 项）全部重跑 `sha256sum -c SHA256SUMS` 确认全部 `OK`，随后应“这边 Linux 够了”的要求删掉 Windows 盘下的 `/mnt/win/ufi103s-backup`，`sync` 后安全卸载并移除 `/mnt/win` 挂载点。

最终 Windows 盘零残留，Ubuntu `/` 剩余 **`9.7G`**，工作区 `~/workspace/ufi103s-debian/` 总计 **`4.0G`**（见 Q5 明细）。

### 5.4 从零照抄能用的实操清单

按顺序执行（**必须先备份核对 LBA 再写盘**）：

1. **原厂运行态取证与 LBA 核对**：通过 `adb` 导出 `/sys/block/mmcblk0/mmcblk0p*/{uevent,start,size}` 与 `/proc/device-tree/soc/gpio-leds`，确认总扇区 `7,634,944`（`3,909,091,328` 字节）且与 `STOCK_PARTITIONS` 一致。
2. **配好单黑名单进 9008**：仅拉黑 `qcserial` 保住 `cdc_acm`，配合 `51-edl.rules` 重载 `udev`，拆壳按住卡槽旁按钮上电进 `05c6:9008`。
3. **9008 全盘与分区备份**：执行 `backup-full-emmc.sh`，确认 22 项 `SHA256SUMS` 与 `verify_stock()` `PASS`。
4. **确保目标盘有 >= 9.4 GB 空间并离线审计**：跑 `flash-edl-full-emmc.sh --prepare-only`，用 `debugfs` 核查 `openstick-sim-changer.sh`（`grep -F -x`）与 22 个 MPSS 固件。
5. **写盘、回填校准并整盘 `cmp`**：带 `--yes --reset` 写盘与整盘回读校验后重启。
6. **无卡先测基带再锁实体卡槽**：用 `SIM_ENABLED=sim:sel2` 跑 `qmicli` 与 `mmcli`，再用 `SIM_ENABLED=sim:sel` 锁回实体卡槽，等十余秒确认 `Modem/0` 上线。
7. **防断网与清场**：固定棒子 RNDIS `host_addr`/`dev_addr` 并给宿主机设置不抢默认网关与 DNS（见 Q6），清掉临时工作目录与缓存并停掉 `adb` 守护进程，留好 `backup/`。
8. **无卡让棒子自己连 2.4G Wi-Fi（按需）**：若暂不插 SIM 卡又想让棒子独立联网（含插充电头挂机），先取消 `WIFI` 热点自启并停掉热点，再连宿舍或路由器的 2.4G Wi-Fi（见 Q10）。

---

## 六、过程中和刷完可能出现的问题

### Q1 棒子进 9008 之后彻底不亮灯，是不是刷死了？

不是。`9008`（EDL / QDL mode）走高通出厂 Boot ROM，比 bootloader 和 Linux 内核都要早，LED 控制脚还没有被任何软件点亮。只要宿主机 `lsusb` 能看见 `05c6:9008` 且安装 `51-edl.rules` 后设备权限为 `crw-rw-rw-+`，就完全正常。

### Q2 只有 4G 的棒子为什么提示要 8G 多空间，为什么不刷最新的 Debian 13？

前面在 3.3 算过账：真正从网上下载的文件一共不到 `840 MiB`（`821.6 MiB` rootfs + `17 MiB` 基础包），并非下 8G 系统。`8.76 GiB`（`9,403,629,568` 字节）是同时放置 `1,000 MiB` 裸分区、`3.64 GiB` 写入盘与 `3.64 GiB` 全盘回读镜像的防变砖临时账单，刷完即可删掉。不选 Debian 13 是因为作者在 `POSTMORTEM.md` 里实测 Debian 13 构建版冷启动后只亮红灯、USB 和 Wi-Fi 都不工作，目前稳定基线是 Debian 12。

### Q3 切回 `sim:sel` 怎么刚等 8 秒也提示 `No modems were found`？

`openstick-sim-changer.sh` 切槽时会执行 `modprobe -r/modprobe qcom-q6v5-mss` 并重启 `rmtfs` 与 `ModemManager`。这批服务重启后重新走 QRTR 发现节点、生成 `/dev/wwan0qmi0` 与 `wwan0at0/at1` 大约要十余秒，刚切换完 8 秒就查询会刚好撞在枚举中途。**副作用要写清楚**：以后手工切换 SIM 槽或刚上电前十几秒见到 `No modems were found`，先看 `4080000.remoteproc: running` 是否成立、等几秒复测即可，别误判成基带坏了。

### Q4 手头没有实体 SIM 卡，软件层面到底测出了什么、哪块还没测到？

同一次实机测试取回三组信号核对清楚：

| 验证目标 | 正向对照（代码路径确实跑了） | 负向 / 边界控制 | 未覆盖部分（客观留白） |
| --- | --- | --- | --- |
| SIM GPIO 切卡可控 | 切 `sim:sel2` 时 `sim:sel2 = 1`；切回 `sim:sel` 后 `sim:sel = 1` 且其余三路为 `0` | 切换中另一路被立即清 `0`，未触发旧脚本全关 bug | — |
| MPSS 基带与 QMI 读卡通路 | `sim:sel2` 下 `qmicli` 读出 `present` / `usim (2)` `ready`，`mmcli` 识别 IMEI `862144066308795`、`SIM/0 active: yes` | 切回空槽 `sim:sel` 后立即跌回 `sim-missing` / `no-atr-received`，说明不是伪造缓存结果 | 外插物理卡座弹片氧化/虚焊或实体卡入网拨号未实测（需插卡后再测） |

### Q5 收尾后宿主机和棒子里分别装好了什么、`workspace` 多了多大？

棒子内现在运行 Debian 12（`6.4.0-rc4` `aarch64`）、`/` 占 `879M`（余 `2.3G`）、USB RNDIS `192.168.68.1:22` SSH、Wi-Fi `wlan0` 热点（`10.42.0.1/24`）及 ADB（`0123456789`），开机默认已锁定 `sim:sel`。宿主机系统层另装有 `ripgrep 15.1.0`；刷机期间曾临时配置过的 `/etc/udev/rules.d/51-edl.rules` 与 `/etc/modprobe.d/blacklist-qcserial.conf` 已在收尾确认不再进 9008 后卸除（见 Q9）。

`workspace` 下只新增一个 `~/workspace/ufi103s-debian/` 目录，实测 **`4.0G`**（其中 95% 以上都是原厂备份，工具和引导包仅 `144M`）：

| 目录 / 文件 | 实测大小 | 作用说明 |
| --- | --- | --- |
| `backup/edl-raw/bak-862144066308795/` | `3.8G` | 整盘原厂镜像 `original-full-emmc.bin`（`3.7G`）+ 19 个独立分区镜像 + `SHA256SUMS` |
| `backup/android-live/` | `45M` | 原厂运行态快照、`PhoneFeatures` 反汇编与设备树记录 |
| `tools/` | `125M` | `edl`（`87M`）、独立 `uv-pkg`（`38M`）、`edl-venv`（`948K`）、`ufi103s-debian`（`480K`） |
| `release/` | `19M` | `ufi103s-debian-v2.2.0-base` 引导包（已删 `17M` `.tar.gz` 压缩包） |
| `README.md` | `8.0K` | 硬件核验、GPIO 对照、刷机、防断网与清理全记录 |

### Q6 为什么棒子一插上电脑就断网了？只改宿主机为什么重启还会复发，最后怎么彻底改好的？

这是这轮最容易踩、而且**“只改宿主机还治标不治本”**的一个坑。

**0. 先用大白话讲清“一插上就断网、一重启又复发”是怎么回事（不讲术语版）**
把电脑想成一个人平时出门上网：家里无线 Wi-Fi 是原本畅通的大门。把这根随身 Wi-Fi 插进电脑 USB 口后，电脑并不觉得它是个“小电脑”，而是把它认成**一根插上来的有线宽带网线**，并且棒子一通电就会主动喊“以后上网和问路都跟我走”。电脑有个死规矩：**永远觉得网线比无线 Wi-Fi 更靠谱、更优先**，于是立刻丢掉原本通畅的无线大门改走棒子——可偏偏棒子里没插手机卡、自己连不上外面，电脑一头扎进空网线死胡同，表现出来就是**一插上去立刻断网**。

为什么后来只改电脑设置一次还不够？因为相当于在电脑门房记了一笔“拦住叫‘张三’的这根线”，但棒子之前没锁死名字，**每次断电重启都会随手编一个新名字**（昨天叫“张三”，今早重启换叫“李四”）。电脑看见陌生人“李四”不在拦截纸条上，就又带着全部流量走回死胡同；直到让棒子每次开机前先摘下临时挂上的锁、写死同一个名字再开门，才算真正治断根。

> 一句话记法：**电脑死认网线比 Wi-Fi 优先，插棒子等于接进一根没通宽带的空网线；而棒子之前每次重启还换新名字，让电脑以前记的拉黑纸条全白写。**

**1. 一插上就断网的技术原因**
棒子内部 `usb0` 配了 `NetworkManager` `shared` 模式（`192.168.68.1/24`），宿主机插上 USB RNDIS 网卡后，会通过 DHCP 拿到 IP、默认网关和 DNS。Ubuntu 桌面给有线以太网分配的路由跃点远低于无线网卡（宿主机 `wlp3s0` 默认路由 metric 为 `20600`），于是系统把全局默认出口和 DNS 一起切去了当时并没有 SIM 卡流量的 `192.168.68.1`，电脑当场断网。

**2. 核查此前“只改宿主机”以及第一次修棒子发现的三层问题**
之前让另一个助手对宿主机做了配置，实机核查 Netplan（`/etc/netplan/90-NM-*.yaml`）与冷重启日志后，发现了三个问题：
- 宿主机原本留有一个更早的 `有线连接 1`（`enx46275ffdee5e`，写入时间 `2026-08-28 23:28:04`），当前这根棒子当时落在 `有线连接 2`（`enx1e85c0871748`）上，而且被设成 `autoconnect = no`、也漏了 IPv6 隔离；
- **最核心的漏网在棒子端未固定 MAC**：棒子 `/usr/sbin/linux-usb-gadget` 调 `gc -a rndis` 时没写 `host_addr` / `dev_addr`，每次重启都会分配新 MAC（开机过 `enxc64d3af71401`、`enx1e85c0871748`，隔天重启又冒出 `enx0e599f0371f1` `有线连接 3` 重新抢网）；
- **更隐蔽的 ConfigFS 写入时机坑**：就算往 `/usr/sbin/linux-usb-gadget` 里补了 `echo "1e:85:c0:87:17:48" > "$f/host_addr"`，如果直接写在 `gc -a rndis` 后面，重启后 `journalctl -b -u linux-adbd-utils` 会连续报错 **`I/O error`**。用独立测试目录实测确认原因：`gc -a rndis` 内部会立刻调用 `usbg_enable_gadget` 绑定 UDC 并建立 `configs/c1.1/rndis.1` 软链，只要该软链存在，Linux 内核 ConfigFS（`f_rndis`）就会因 `opts->refcnt > 0` 拒绝修改 `host_addr` / `dev_addr`（`-EBUSY`，`dash` 打印成 `I/O error`）。

**3. 双端彻底修法、合并清理为“有线连接 1”与冷重启实测**
把棒子端软链时机修好，并把宿主机陈旧的 `有线连接 1` 和临时随机冒出的 `有线连接 3` 删掉，把真正对应本棒子的 `有线连接 2` 重命名为唯一入口 **`有线连接 1`**（笔记本原生有线口 `netplan-enp2s0` 保持未动）：

| 端侧 / 对象 | 位置 / 接口 | 最终配置 |
| --- | --- | --- |
| 棒子端 USB Gadget | `/usr/sbin/linux-usb-gadget` | `gc -a rndis` 后先执行 `gc -d` 解绑 UDC，临时删除 `configs/*/rndis.*` 软链，用 `printf` 写入 `host_addr=1e:85:c0:87:17:48`、`dev_addr=6a:69:1b:1b:3a:ed` 后再重新 `ln -s` 挂回，最后随 `gc -e` 启用 |
| 宿主机 USB 连接 | `有线连接 1`（`enx1e85c0871748`，原 `有线连接 2` 重命名；旧 `有线连接 1` 与临时 `有线连接 3` 已删） | `autoconnect=yes`（`priority=0`），`ipv4/ipv6.never-default=yes`，`ipv4/ipv6.ignore-auto-dns=yes` |

改完直接执行 `adb shell reboot` 做冷重启实测：
- **日志无报错且一次性固定 MAC**：棒子 `journalctl -b -u linux-adbd-utils` 零 `I/O error`；宿主机内核 `rndis_host` 一次性以 `1e:85:c0:87:17:48`（`enx1e85c0871748`）枚举上线，未新建 `有线连接 2` 或 `有线连接 3`，`有线连接 1` 自动激活拿到 `192.168.68.76/24`；
- **不断外网与 DNS**：`ip route` 默认出口留在 `default via 192.168.1.1 dev wlp3s0 proto dhcp src 192.168.1.5 metric 20600`，`192.168.68.0/24` 仅走直连子网路由；`resolvectl status` 中 `wlp3s0` 为 `Default Route: yes`，`enx1e85c0871748` 为 `Default Route: no`；`curl -fsSIL --max-time 6 https://www.baidu.com` 返回 `HTTP/1.1 200 OK`；
- **SSH 照通**：`ping 192.168.68.1` 平均延迟 `0.569 ms`（0% 丢包），`192.168.68.1:22` 自动连通。

**副作用要写清楚**：以后一旦插上真实 SIM 卡、而且**确实想让电脑通过 USB 共享走棒子的 4G 流量上网**，必须把 `有线连接 1` 的 `ipv4.never-default` 改回 `no`（按需放开 DNS），否则电脑只会把它当纯内网 SSH 网卡使用，不会将外网流量转进去；如果想恢复成平时插着不自动连、用前手动开关，改 `autoconnect no` 再用 `nmcli device connect/disconnect enx1e85c0871748` 即可。

### Q7 之前的“有线连接 1”和“有线连接 2”是同一根棒子吗？今早插上怎么变成“有线连接 3”了？

先对齐名称：Ubuntu 的无线 Wi-Fi 列表里一直没有这两个名字（无线侧只有日常连接的路由和热点），对话里随口说到的“1 / 2 / 3”指的都是电脑系统里的 **有线连接 1 / 2 / 3**——原因是棒子插进 USB 口后伪装成了有线网口。

按宿主机留下的系统时间戳与日志时间线核对，**最早的旧“有线连接 1”不是这根 21 块钱的棒子；但“有线连接 2”和今早冒出来的“有线连接 3”确实都是同一根新棒子自己换名字分出来的**：

| 时间点 | 电脑里的连接名与网卡 | 真实来源与处理去向 |
| --- | --- | --- |
| `2026-08-28 23:28:04` | 旧 `有线连接 1`（`enx46275ffdee5e`） | 电脑刚装完系统一周时的历史连接，比 `11 月 26 日` 买到这根 21 块棒子早了 3 个月（8 月日志已滚清，无法反查当年具体设备，但不是本次棒子）；仅在昨夜被改过配置、从未真实接通，已删除 |
| `2026-11-28 14:50:37` | `有线连接 2`（`enx1e85c0871748`） | 昨天刚刷完这根 21 块棒子后实际接通的接口；已保留全部防断网规矩并重命名为唯一的 **`有线连接 1`** |
| `2026-11-29 11:20` 左右 | `有线连接 3`（`enx0e599f0371f1`） | 因为 Q6 里提到昨晚直接写 `host_addr` 被 ConfigFS 拒写报 `I/O error`，今早重新上电后棒子又随机编出新 MAC，Ubuntu 才自动新建了 3 号连接；正是靠这条线索追出 `gc -d` + 软链解绑写入根因，修好后已删除 |

### Q8 “自动连”是指自动连 SSH 还是自动走棒子上网？所谓改网卡与防抢网，说白了到底动了多少代码？

把电脑里的网路拆成**两条完全不相干的线**，立刻就能明白：
1. **外网大门线（家里的 Wi-Fi `wlp3s0`）**：管你刷网页、看视频、推 GitHub。它一直正常开着，几乎没碰过。
2. **桌面小对讲线（棒子插上 USB 后与电脑连通的 `有线连接 1`）**：**唯一用途就是让电脑找到桌面上这根 `192.168.68.1`，好让你用 SSH 登进去敲命令。**

所以前文说的几个动作，对应到大白话其实就是：
- **“自动连”指的是自动接通这条 SSH 小对讲线，绝不是让电脑改走棒子上百度**：目前设的是 `connection.autoconnect: yes`，意思是棒子插上几秒后对讲通道就自动通了，你可以直接 `ssh 192.168.68.1`；只要 `ipv4/ipv6.never-default` 和 `ignore-auto-dns` 都是 `yes`，外网流量照样走家里 Wi-Fi。至于手动连/断的权限，实机查 `connection.permissions: --`、`org.freedesktop.NetworkManager.network-control: yes`、`settings.modify.system: yes`，普通桌面账号不需要 `sudo` 就能随时 `nmcli device connect/disconnect enx1e85c0871748` 或改回 `autoconnect no`。
- **说白了全部改动就十来行，两处各自做了什么**：
  1. **棒子里面改了十来行开机脚本**（`/usr/sbin/linux-usb-gadget`）：加了 `gc -d` 解锁、摘挂软链和写入固定 MAC，让棒子每次重启都用同一名字报到。
  2. **宿主机没有自己手写任何新代码文件**：只是敲了一条系统命令 `nmcli` 拨好开关（自动接通 = 开、默认网关 = 关、自动 DNS = 关），Ubuntu 桌面网络管理器自己把结果持久化在自带的 Netplan 托管配置 `/etc/netplan/90-NM-2c2b5fb2-9ee5-3a54-b457-5123df01f97f.yaml`（`-rw-------`）里。

> 一句话记法：**“自动连”只是自动把你和棒子之间的 SSH 对讲通道接通，刷网页的外网始终老实走你的 Wi-Fi；全部改动说白了就是棒子里多写十来行锁死名字的代码，加电脑上一条拨好防抢网开关的系统命令。**

### Q9 宿主机防抢网只靠哪几个开关？会不会误伤手机、ESP32 或另外两根同款棒子？

1. **本机真正起防抢网作用的就 4 个开关 + 1 个固定绑定**（并已做手工拔插验证：`12:18:33` 拔下、`12:19:07` 重插后仍直接接入 `有线连接 1`，`ping 192.168.68.1` 平均 `0.726 ms` 零丢包，未新建连接）：
   - **4 个防抢网核心开关**：`ipv4.never-default=yes`（保默认出口留在 Wi-Fi，最关键）、`ipv4.ignore-auto-dns=yes`（拒收棒子 DNS，第二关键）、`ipv6.never-default=yes`、`ipv6.ignore-auto-dns=yes`；
   - **1 个专属匹配条件**：`connection.interface-name=enx1e85c0871748`（`enx...` 直接由棒子固定好的 MAC 生成，只管这一根）；
   - **最终状态**：第 1 根刷机收口后，**这个棒子现在的网络相关的设置在本机已经屏蔽了**——宿主机只给它留通 `192.168.68.1` 的 SSH 内网通道，日常上网出口和 DNS 均不受它影响。

2. **会不会误伤电脑上的其他设备？**
   - **`有线连接 1` 的防抢网配置零误伤**：只命中 MAC `1e:85:c0:87:17:48` 这根棒子；笔记本原生网口 `enp2s0`、手机 USB 共享网络、Type-C 有线扩展坞网卡或别的棒子都不会命中它。
   - **刷机用过的两条宿主机规则已顺手拆干净**：
     - `/etc/udev/rules.d/51-edl.rules` 只匹配 `05c6:9008` 等 6 个下载/内存调试 USB VID:PID，与原有 `/etc/udev/rules.d/99-esp32.rules`（`303a`）完全错开；
     - `/etc/modprobe.d/blacklist-qcserial.conf`（`blacklist qcserial`）是唯一一条按内核驱动生效的全局黑名单。它不挡 ESP32 `cdc_acm`、CH340 / CP210x / FTDI 串口、手机 ADB 或这根 Debian 棒子（走 `rndis_host`），**只会拦住同样依赖 Linux `qcserial` 串口驱动的旧式高通 / Sierra 蜂窝模组**。确认这根棒子不再进 9008 后，已实际运行第 7 章 `# 8` 将这两份文件从宿主机删除并重新加载 `qcserial`（`/etc/udev/rules.d/` 仅剩原有的 `99-esp32.rules`）；后续刷另外两根同款棒子时再当场按第 7 章 `# 1` 补回即可。

3. **如果手头有 3 根同款棒子，以后刷第 2、第 3 根怎么处理才不冲突？**
   - **原机备份一机一档**：每根棒子必须独立走一次 9008 备份得到各自的 `bak-<15位IMEI>` 目录，绝不能把第 1 根的 `fsc`/`fsg`/`modemst1`/`modemst2`/`persist` 写入第 2、第 3 根；
   - **每根固定互不相同的本地单播 MAC**：第 1 根已经用了 `host_addr=1e:85:c0:87:17:48`，第 2、第 3 根刷完各自在 `/usr/sbin/linux-usb-gadget` 里递增末字节设为互不重复的单播 MAC（例如 `1e:85:c0:87:17:4a`、`1e:85:c0:87:17:4c`，保持首字节 `1e` 为本地管理单播即可），这样多根同时插电脑也不会 MAC 撞车；
   - **宿主机按新网卡名各配一次**：第 2、第 3 根上线后分别对应各自的 `enx<MAC>`，按第 7 章 `# 6` 给它各自加上那 4 个防抢网开关即可。

### Q10 没插 SIM 卡，怎么让棒子自己连宿舍 Wi-Fi 上网？

刷完 Debian 12 之后，只要棒子本身没插卡，插电脑上并不会自动有外网（见 Q6，`usb0` 配了 `never-default=true` 且宿主机也没给它开共享）。想让它自己连宿舍网、拔下来插充电头也能单独在线，核心只有两步：**停掉自带热点 + 连 2.4G Wi-Fi**。

**0. 插混未刷机棒子的一个小插曲**
手头几根同款外壳长相一致，我一开始顺手插进电脑的是另一根还没刷机的原厂棒子：`lsusb` 同样报 `05c6:9091`，`adb` 串号是 `318a18ef`（IMEI `862144066413488`，`msm8916_32_512-userdebug 4.4.4 KTU84P eng.zhongxingfeng.20230327 test-keys`，`Linux version 3.10.28`）。拔下换回已刷好的那根后，立即枚举为 `18d1:d001`（ADB `0123456789`、网卡 `enx1e85c0871748`）。多根同款一起折腾时建议外壳贴标签区分。

**1. 为什么刚刷完自己不上网、又为什么只能连 2.4G**
- **默认被热点占着**：查 `nmcli dev` 与 `/etc/NetworkManager/system-connections/`，棒子出厂镜像里 `WIFI.nmconnection` 把 `wlan0` 设成了 `802-11-wireless.mode: ap`（SSID `4G-WIFI`，`connection.autoconnect: 是`），上电就自己发热点，不会去连外部路由器。
- **内置规则早就给 Wi-Fi 让好了路**：查 `/etc/NetworkManager/system-connections/usb.nmconnection`，里面写好了 `method=shared`、`address1=192.168.68.1/24`、`never-default=true`、`route-metric=1500`。也就是说，只要把 `wlan0` 切去连路由器，默认出口就会自然落到 `wlan0`（`metric 600`），完全不会跟 `usb0` 打架。
- **硬件只支持 2.4GHz**：棒子上的高通 `wcn36xx`（`dmesg` 显示 `WCN v2.0 RadioPhy`）只跑 2.4GHz 频段。我笔记本平时连的是宿舍路由器的 5G 信号 `CU_FnED_5G`，棒子搜不到它，必须连同一路由器的 2.4G 信号 `CU_FnED`（`WPA1 WPA2`）。
- **`adb shell` 跑 `nmcli` 的分页坑**：直接在 `adb shell` 里敲 `nmcli` 会拉起 `--More--` 分页器卡住会话；而且这根棒子的精简 `adbd` 不支持无 pty 模式，加 `adb shell -T` 会直接报错 `error: device only supports allocating a pty`。解决办法是在 `adb shell` 引号内加 `PAGER=cat` 或管道接 `| cat`。

**2. 实操命令与连通性实测**
先取消 `WIFI` 热点自启并停用热点，再扫描并连上 `CU_FnED`（命令见第 7 章 `# 9`，密码用占位符表示）：
- 连接成功后实测 `ip -br addr show wlan0` 拿到 `192.168.1.6/24`；`ip route` 显示 `default via 192.168.1.1 dev wlan0 proto dhcp src 192.168.1.6 metric 600`，`usb0` 保持 `192.168.68.0/24 ... metric 1500`；
- `PAGER=cat nmcli -f NAME,TYPE,AUTOCONNECT con show` 确认 `CU_FnED` 为 `AUTOCONNECT: 是`、`WIFI` 为 `否`；
- `ping -c 3 -W 2 223.5.5.5` 3 包 0% 丢包（`14.349–16.762 ms`），`ping -c 2 -W 2 baidu.com` 解析出 `111.63.65.247`（0% 丢包，`18.343–31.465 ms`），用棒子内置 `python3` 访问 `https://www.baidu.com` 返回 `HTTPS: 200`（说明宿舍路由器已统一完成拨号/认证，无需单设备再过校园网网页 Portal）；
- 从笔记本测试 `192.168.1.6:22` TCP 端口直连可达。

**副作用要写清楚**：停掉 `WIFI` 的 `autoconnect` 并连上 `CU_FnED` 后，棒子不再发射 `4G-WIFI` 热点。以后把它带出宿舍插在充电头上时，手机搜不到 `4G-WIFI`，必须先插电脑走 `192.168.68.1` 或 `adb shell` 切回热点或添加新 Wi-Fi；另外如果换到类似 `HBU-WEB` 这类要求每台设备单独过网页认证的校园网，连上 Wi-Fi 后 `ping 223.5.5.5` 仍会不通，需要在棒子里再用 `curl` 或脚本补一次 Portal 登录。

### Q11 Ubuntu 设置里“USB 以太网”开着是什么意思、有什么用？为什么开着还不抢网络？

插上棒子后，在 Ubuntu 桌面“设置 → 网络”与右上角快捷面板里，会看到 **`USB 以太网` 显示 `已连接` 且开关处于开启状态**，同时 `Wi-Fi`（`CU_FnED_5G`）也保持开启：

![Ubuntu 桌面网络设置：USB 以太网与 Wi-Fi（CU_FnED_5G）同时开启](../../assets/ufi103s-ubuntu-usb-ethernet-and-wifi-settings.jpg)

**1. 这个开关是什么意思、有什么用**
- **本质**：棒子的 `usb0` 通过 USB RNDIS 虚拟出了一张有线网卡，Ubuntu 把它识别为 `enx1e85c0871748`（界面上显示成“USB 以太网”）。开关开着，意味着笔记本和棒子之间通过 USB 数据线接通了一条 `192.168.68.0/24` 的点对点内网通道（笔记本 `192.168.68.76` ↔ 棒子 `192.168.68.1`）。
- **开着的作用**：不依赖任何路由器就能低延迟直连棒子（`ssh` / 传文件），就算宿舍 Wi-Fi 断了或把棒子带到没网的地方，插上 USB 线照样能管理它；以后插上实体 SIM 卡想让笔记本走棒子 4G 上网，也是靠这张网卡走数据。
- **关掉会怎样**：只是把笔记本和棒子之间这条 `192.168.68.x` 的 USB 内网通道断开，不影响 `adb`，也不影响棒子自己连着 `CU_FnED` 上网（依然可以走 Wi-Fi 连 `192.168.1.6`）。

**2. 为什么它开着却没有抢网络（三组信号同次取证）**
按 Ubuntu 默认策略有线网卡跃点低于 Wi-Fi，开着确实应该抢网；它现在没抢，靠的是 Q9 提到的固定 MAC 绑定与 `有线连接 1` 的 4 个隔离开关。我在同时开启 `USB 以太网` 与 `Wi-Fi` 时，实机抓取宿主机同一次运行的三组信号确认如下：

| 验证维度 | 实测命令与输出证据 | 说明 |
| --- | --- | --- |
| 正向对照（USB 通道确实通着） | `ip route` 含 `192.168.68.0/24 dev enx1e85c0871748 proto kernel scope link src 192.168.68.76 metric 100` | `USB 以太网` 真正在工作，只承接 `192.168.68.0/24` 直连棒子网段 |
| 负向结果（默认出口与 DNS 没被抢走） | `ip route` 默认出口为 `default via 192.168.1.1 dev wlp3s0 proto dhcp src 192.168.1.3 metric 20600`；`resolvectl status` 中 `wlp3s0` 为 `Default Route: yes`（DNS `192.168.1.1 fe80::1`），`enx1e85c0871748` 为 `Default Route: no` | 笔记本所有外网与域名解析仍走 `wlp3s0`（也未与 `198.18.0.0/30 dev Meta` 冲突） |
| 排除干扰变量（确实是 4 个开关生效） | `nmcli con show "有线连接 1"` 实查 `connection.autoconnect: 是`、`connection.interface-name: enx1e85c0871748`，且 `ipv4.never-default`、`ipv4.ignore-auto-dns`、`ipv6.never-default`、`ipv6.ignore-auto-dns` 全为 `是` | 并非靠关掉开关才不抢网，而是在连接开着的前提下由 4 个开关把默认网关和 DNS 挡在门外 |

### Q12 从 SSH 连接来看，走 Wi-Fi（`192.168.1.6`）和走 USB（`192.168.68.1`）有什么区别？

既然棒子现在同时连着宿舍 Wi-Fi（`192.168.1.6`）和电脑 USB（`192.168.68.1`），实机查 `/etc/ssh/sshd_config.d/20-ufi103s-usb.conf` 与 `iptables -S`：
- 棒子里只跑着同一个 `ssh.service`，`20-ufi103s-usb.conf` 规定了 `AddressFamily inet`、`PubkeyAuthentication yes`、`PasswordAuthentication yes`、`KbdInteractiveAuthentication no`、`PermitRootLogin no`；当前 `/home/user/.ssh/` 下还没有 `authorized_keys`。
- `iptables -S` 明确放行了 `-A INPUT -i usb0 -p tcp -m tcp --dport 22 -j ACCEPT` 与 `-A INPUT -i wlan0 -p tcp -m tcp --dport 22 -j ACCEPT`，其余接口 `-A INPUT -p tcp -m tcp --dport 22 -j DROP`（挡住从 4G 蜂窝口入站）。
- 在笔记本用 `ssh -o BatchMode=yes user@192.168.68.1` 与 `user@192.168.1.6` 实测，两者均直接返回同一批认证方式 `Permission denied (publickey,password).`。

单从 **SSH 连接体验、稳定性与安全边界** 来看，两条路的具体区别如下：

| 对比维度 | USB SSH（`ssh user@192.168.68.1`） | Wi-Fi SSH（`ssh user@192.168.1.6`） |
| --- | --- | --- |
| 进到的系统与权限 | 完全相同（同一台 `4G-wifi`、同一个 `user` 账号，均禁 `root` SSH 登录） | 完全相同 |
| IP 地址稳定性 | **永远固定为 `192.168.68.1`**，不依赖任何路由器 | 由宿舍路由器 DHCP 分配，**重启或租约到期后可能变 IP**（需路由器绑定或配静态 IP / `avahi` mDNS 固定找法） |
| 网络安全暴露面 | **物理线点对点直连**，只有这台插着棒子的电脑能连 | 暴露在整个 `CU_FnED` 宿舍局域网内，**同一 Wi-Fi 下所有设备都能扫到 `192.168.1.6:22`**（开启 Wi-Fi SSH 前务必改掉镜像默认密码并优先上公钥） |
| 延迟与传文件速度 | 直连不经过路由器，延迟 `< 1 ms`，`scp`/远程编辑文件不占宿舍 Wi-Fi 带宽 | 需经“笔记本 → 路由器 → 棒子 2.4G”两跳无线，高峰期延迟会有抖动，传大文件明显慢于 USB |
| 什么情况会断开 | 关掉 Ubuntu 的“USB 以太网”开关，或拔下插充电头时立刻断开 | **不依赖电脑 USB 口**，拔下来插充电头/充电宝也能连；但宿舍 Wi-Fi 断开或换到外面网络后会失联 |

实际搭配下来，平时插电脑上改配置、传文件优先用 `192.168.68.1`（稳且快、充当救砖底线）；拔下来插充电头长期挂机时，再用改好密码/公钥的 Wi-Fi 地址去连。

### Q13 以后插真实 SIM 卡上网还有哪些常见踩坑？

- **断电插卡再上电**：手机 SIM 卡座不支持热插拔，务必先拔棒子、装好卡再供电。
- **不要抢占端口与重复拨号**：不要在 `NetworkManager` 自动拨号期间反复手工运行 `nmcli connection up modem`，也不要让 VoCat 与 `ModemManager` 同时读写 `/dev/wwan0qmi0` / `/dev/wwan0at0`。
- **初次登录改密码**：USB SSH 和 `wlan0` 热点均采用镜像默认凭据，连上后先修改账户与热点密码。

---

## 七、命令速查

```bash
# 1. 仅拉黑 qcserial（保留 cdc_acm 防影响 ESP32 开发板）并重载 USB 9008 规则
sudo cp ~/workspace/ufi103s-debian/tools/edl/Drivers/51-edl.rules /etc/udev/rules.d/51-edl.rules
echo 'blacklist qcserial' | sudo tee /etc/modprobe.d/blacklist-qcserial.conf >/dev/null
sudo modprobe -r qcserial
sudo udevadm control --reload-rules && sudo udevadm trigger --subsystem-match=usb

# 2. 9008 全盘物理备份与校验
EDL=~/workspace/ufi103s-debian/tools/edl-run \
  ~/workspace/ufi103s-debian/tools/ufi103s-debian/scripts/backup-full-emmc.sh \
  ~/workspace/ufi103s-debian/backup/edl-raw/bak-862144066308795

# 3. 无修改只读审计 Debian rootfs 内部切卡脚本与 MPSS 固件数量
/usr/sbin/debugfs -R "cat /usr/sbin/openstick-sim-changer.sh" rootfs.raw.img
/usr/sbin/debugfs -R "ls -l /lib/firmware" rootfs.raw.img | grep -E "mba\.mbn|modem\." | wc -l

# 4. 棒子内：板载 eSIM 与实体卡槽切换 + UIM/基带检查（切换后等十余秒再查 ModemManager）
SIM_ENABLED=sim:sel2 /usr/sbin/openstick-sim-changer.sh
qmicli -d /dev/wwan0qmi0 -p --uim-get-card-status
SIM_ENABLED=sim:sel /usr/sbin/openstick-sim-changer.sh
ufi103s-modem-test && mmcli -m any

# 5. 棒子内固定 RNDIS host_addr/dev_addr（写入 /usr/sbin/linux-usb-gadget：gc -a rndis 后先 gc -d、临时解绑软链写入再重新建链）
gc -a rndis
gc -d >/dev/null 2>&1 || true
for c in "$CONFIGFS"/configs/*/rndis.*; do
    [ -L "$c" ] || continue
    f=$(readlink -f "$c")
    cfg=$(dirname "$c")
    name=$(basename "$c")
    rm -f "$c"
    printf "1e:85:c0:87:17:48" > "$f/host_addr"
    printf "6a:69:1b:1b:3a:ed" > "$f/dev_addr"
    ln -s "$f" "$cfg/$name"
done

# 6. 宿主机删除陈旧连接后把本棒子命名并设为“有线连接 1”，开启 IPv4/IPv6 防抢网关/DNS
nmcli connection modify "有线连接 1" connection.autoconnect yes ipv4.never-default yes ipv4.ignore-auto-dns yes ipv6.never-default yes ipv6.ignore-auto-dns yes
nmcli device connect enx1e85c0871748
nmcli device disconnect enx1e85c0871748

# 7. 复验本地原厂备份校验和
(cd ~/workspace/ufi103s-debian/backup/android-live && sha256sum -c SHA256SUMS)
(cd ~/workspace/ufi103s-debian/backup/edl-raw/bak-862144066308795 && sha256sum -c SHA256SUMS)

# 8. 确认短期不再进 9008 后，卸载宿主机刷机规则并恢复 qcserial 驱动（以后刷其他同款棒子可随时再按 #1 装回）
sudo rm -f /etc/udev/rules.d/51-edl.rules /etc/modprobe.d/blacklist-qcserial.conf
sudo modprobe qcserial
sudo udevadm control --reload-rules && sudo udevadm trigger --subsystem-match=usb

# 9. 无卡时停掉棒子默认热点并连接宿舍 2.4G Wi-Fi（adb shell 内跑 nmcli 需加 PAGER=cat 防分页卡住）
~/workspace/tool/platform-tools/adb shell "
PAGER=cat nmcli connection modify WIFI connection.autoconnect no
PAGER=cat nmcli connection down WIFI
PAGER=cat nmcli device wifi rescan
PAGER=cat nmcli device wifi connect 'CU_FnED' password '<宿舍WiFi密码>'
ip -br addr show wlan0; ip route
ping -c 3 -W 2 223.5.5.5
"
```

---

## 八、一句话总结

花 21 块钱买到真高通 `MSM8916` 的 `UFI103S` 之后，看清它能当极简 Linux 迷你主机的定位与边界，走完“查清 LBA 与 SIM GPIO → 保驱动与借空间准备 → 9008 备份、审计与回读 `cmp` → 切板载 eSIM 验通基带锁实体卡槽 → 固定 RNDIS MAC 并隔离网关 DNS 防断网”，就能稳稳交付一台最小最便宜的 Debian 12 迷你主机。
