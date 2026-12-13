---
title: '为玩Galgame购入小米平板2：验机、清盘与优化记录'
description: '因宿舍冬季 23:47 准时断电无法长时间串流、加上 UU 远程高画质收费，为了能在床上流畅玩未移植的 PC Galgame 并收一台便携小电脑，129.5 元从闲鱼收来一台 4+64G 双系统小米平板 2（Windows 10 专业版 1607，Build 14393.0）。本文记录从下单收货、在无内置 OpenSSH 的 1607 上绕过 CREATOR OWNER 权限报错（268435456）和 v9.8 拆分进程重置连接（Connection reset）打通 Win32-OpenSSH v9.5，到底层验机核验真双通道 4GB 内存、Toshiba 064G70 eMMC 与 20,736 mWh 电池，再到分四轮卸载前任遗留游戏、强拆 MuMu 模拟器守护进程树与内核驱动 MuMuVMMDrv、把游戏/漫画/梯子/驱动整理进 C 盘根目录、删除错版驱动 oem29.inf 退回 2015 原厂 oem20.inf（1.0.2.5）救活前置摄像头 OV5693、恢复 MinAnimate=1 窗口动画、最终实现平板本地无密码开机且支持宿主机与跨网自动按 MAC（74:23:44:**:**:88）免密 SSH 连入的完整过程，以及过程中 11 个实际疑问的逐条解答。'
pubDate: '2026-12-13T15:24:10+08:00'
heroImage: '../../assets/mipad2-13-final-clean-desktop.jpg'
category: '开发'
type: 'ai-organized'
---

# 为玩Galgame购入小米平板2：验机、清盘与优化记录

最近迷上了掏垃圾，当垃圾佬。为什么要买这个小米平板2呢？一是因为这个宿舍冬季开始断电，每天十一点四十七准时断电，导致我的电脑无法长时间串流，加之这个UU远程高画质和高帧率开始收费，我不能在在床上流畅的玩没有移植的galgame；二是我也是很想要一个移动小电脑的，看到这个米板2价格这么便宜，在一天上午上课玩手机摸鱼，没忍住顺手买了..

> **核心背景**：2026 年 12 月 7 日在闲鱼以 **129.50 元（包邮）** 拍下一台二手小米平板 2（`Mipad2`，`4+64G` 双系统，刷了 `Windows 10 专业版 1607`，OS 版本 `14393.0`）。12 月 10 日签收后 C 盘总容量 `43.93 GB` 只剩 **`9.67 GB`**，桌面堆着 `desktop.ini`、MuMu 模拟器、WPS、360/2345/鲁大师残留和前任留下的 `17.2 GB` 迅雷下载。宿主机是原生 Ubuntu Linux（内网 `192.168.1.5/24`，后曾切手机热点 `172.27.148.105/24`，开着 `ufw` 防火墙）。最终借助局域网搭桥装进 `Win32-OpenSSH v9.5.0.0p1-Beta`，远程接管完成底层验机、救活前置摄像头、清出 **`25.32 GB`** 空间，并把脚本与密钥归档进 `~/workspace/mipad2-win10/`。
>
> **本文结构**：一、是什么（购入经过与初始底子）→ 二、买来能做什么与性能边界 → 三、怎么连进去（Win10 1607 部署 SSH 的两次踩坑）→ 四、底层验机与现状盘点 → 五、分步清理、救活前摄与最终整理 → 六、补充问答（Q1–Q11）→ 七、从零照抄清单 → 八、命令速查 → 九、一句话总结。

## 💡 速览

| 阶段 | 核心事实与处理结果 |
| --- | --- |
| 是什么 | 129.5 元收的二手小米平板 2（`MIPad-P4` BIOS），真双通道 4GB 内存（可用 `3.93 GB`）+ Toshiba `64 GB` eMMC + 双系统 13 分区 |
| 怎么连进去 | 1607 无内置 `OpenSSH.Server`，用 Ubuntu 临时 HTTP 站下发绿色包；踩过 `C:\ProgramData\ssh` 继承权限报错与 `v9.8` `sshd-session` 断连两坑，换成 `v9.5` + `icacls` 按 SID 锁权打通 |
| 验机结果 | 0 次蓝屏/盘错/WHEA，核心 `32.6 °C`，电池满电读数 `20,736 mWh`；唯一瑕疵是前摄 `OV5693` 报代码 `10` 与虚屏残留 `ROOT\DISPLAY\0000` 代码 `28` |
| 清理与救修 | 卸 B 站/WPS/360/2345/鲁大师残留 + 删 4 款前任 R18 游戏 + 强拆 MuMu 守护进程树与内核驱动 `MuMuVMMDrv`；退回 2015 原厂 `oem20.inf`（`1.0.2.5`）救活 `OV5693` |
| 最终交付 | C 盘从 `9.67 GB` 升至 **`34.992 GB`**；根目录规整 `Games`/`Comic`/`Clash`/`Drivers`；本地改回空密码，电脑与跨网靠私钥 + `MAC 74:23:44:**:**:88` 自动寻址免密直连 |

---

## 一、是什么：129.5 元收来的 4+64G 小米平板 2

### 1.1 闲鱼购入经过与到货初探

12 月 7 日中午在闲鱼看到一台标价 **129.6 元包邮** 的二手小米平板 2，描述写着“刷了 Win10 系统，Intel x5-Z8500 处理器，4+64G，7.9 寸屏，轻微磕碰划痕”。因为机器一共才一百多块，走平台“验货宝”光验货费就得三四十，12:27 直接和卖家沟通关掉验货宝不砍价拍下，实付 **129.50 元**。卖家拍了前面板开机 `admin` 登录屏与金属背壳照片确认成色后，当天 `18:03` 发货。

![闲鱼商品页详情：4+64G、Intel x5-Z8500、Win10、¥129.6](../../assets/mipad2-01-phone-xianyu-listing.jpg)

![12 月 7 日聊天沟通：关掉验货宝不砍价直拍](../../assets/mipad2-02-phone-xianyu-chat-no-inspection.jpg)

![卖家实拍开机正面屏，当时锁屏显示 admin](../../assets/mipad2-03-phone-xianyu-front-video.jpg)

![卖家补拍金属背面照片并完成付款](../../assets/mipad2-04-phone-xianyu-back-photo.jpg)

12 月 10 日下午 `15:59` 物流签收。拆开试了下发现电源键略有一点松，又和卖家多问了两句系统里的软件。卖家在 `17:21` 回复说，系统里有个切换回安卓的软件，只是安卓版本太低老装不上软件，所以他平时自己在 Win10 里装了 MuMu 模拟器，顺带留了个代理用来看漫画（涉及个人信息的昵称、头像与代理说明已在截图中打码）。

![12 月 10 日物流签收界面](../../assets/mipad2-05-phone-xianyu-delivered.jpg)

![12 月 10 日 17:21 卖家说明安卓切回软件与 MuMu 模拟器用途（隐私与代理部分已打码）](../../assets/mipad2-06-phone-xianyu-seller-mumu-e-site.jpg)

当天晚上 `22:25` 自己刚下载了图吧工具箱（`TubaWinUi3_Po...`）准备简单验下机，顺手点进设置里的“临时文件”和下载目录翻了一遍，却看到里面躺着前任留下的漫画、`Clash.for.Windows` 和迅雷下载任务，空间已经很紧张。

<div style="max-width: 460px; margin: 0 auto;">

![12 月 10 日晚翻看存储“临时文件”与下载目录时的实拍](../../assets/mipad2-07-first-night-downloads.jpg)

</div>

很难绷的是这个老哥连这个本子和黄油都没删除就给我发过来了，这何尝不是一种ntr()

后来先简单删过一次 360/QQ 等表层软件还是觉得乱，12 月 12 日晚上 `23:27` 决定让 AI 接手连进平板做一次彻底验机和整顿；12 月 13 日凌晨 `01:58` 完成了闲鱼订单确认收货（订单号已在截图中打码）。

![12 月 13 日凌晨 01:58 闲鱼订单交易成功页（¥129.50）](../../assets/mipad2-12-phone-xianyu-order-done.jpg)

### 1.2 到手软硬件基准状态

在平板的“设置 → 系统 → 关于”页面以及后续 SSH 连入后读取到的硬件基准信息如下：

![平板“设置 → 系统 → 关于”实拍：Windows 10 专业版 1607（14393.0）、4.00 GB 内存](../../assets/mipad2-08-win10-about-1607.jpg)

| 维度 | 到手初始实测值 |
| --- | --- |
| 主板与 BIOS | `Xiaomi Inc Mipad2`，BIOS：`Byosoft Corporation` `MIPad-P4.X64.0043.R03.1603071414`（`2016/3/7`），序列号 `A3P4****1924`（已部分脱敏） |
| 处理器 | `Intel(R) Atom(TM) x5-Z8500 CPU @ 1.44GHz`（4 核 4 线程，x64） |
| 内存 | `BANK 0 (ChannelA-DIMM0)` `2 GB` + `BANK 1 (ChannelB-DIMM0)` `2 GB`，`SK hynix 1600 MHz`，系统可见 **`3.93 GB`**（接手时剩余 `2.14 GB`） |
| 存储与分区 | `Toshiba 064G70`（`58.24 GiB`，序列号 `bb****24`）；磁盘 0 共 13 个分区（含 `12 GB` + `1.88 GB` 等安卓双系统分区，以及 `43.93 GB` NTFS 的 `C:` 盘，初始仅剩 **`9.67 GB`**） |
| 操作系统 | `Microsoft Windows 10 专业版`，版本 `1607`（Build `14393.0`，组织名 `MIPAD2`，安装日期 `2021/11/10`，通过 `KMSpico` 激活，`wuauserv` 更新服务禁用，`energy.dll` 被精简） |
| 显示与触控 | `Intel(R) HD Graphics`（`20.19.15.4380`），面板 `DISPLAY\MS_9001`（`12cm × 16cm`），`1536 × 2048 @ 59 Hz`，支持 10 点触控 |
| 无线与接口 | `Broadcom 802.11ac Wireless PCIE Full Dongle Adapter`（MAC：`74-23-44-**-**-88`，驱动 `1.558.53.1`）、蓝牙、`Intel USB 3.0 xHCI` |
| 初始异常与隐患 | `Guest` 账户处于开启且无密码状态；电源方案锁定`高性能`；设备管理器有 2 个报错（`ROOT\DISPLAY\0000` 代码 `28`、`Camera Sensor OV5693` 代码 `10`）；桌面显示 2 个 `desktop.ini` |

---

## 二、买来能做什么：真 4G 内存的性能边界与踩坑预期

收到货第二天（12 月 11 日凌晨 `00:42`）先装了一个新版 64 位**哔哩哔哩桌面客户端**（安装包 `bili_win-install.exe` `200.4 MB`，装完本体加缓存共 `506.2 MB`），实际一点开就卡到几乎不可用，最后直接删掉了。

这次卡顿把小米平板 2 这套平台的能力边界测得很清楚：
- **加分项在内存**：小米平板 2 原厂标配只有 2GB 内存，跑 Win10 会不停吃虚拟内存；这台是改过/高配的双通道 4GB 物理内存，轻度切窗和常驻小工具比 2GB 版从容很多。
- **硬瓶颈在 CPU 与闪存**：`Atom x5-Z8500` 是 2015 年低功耗入门级四核，加上 64GB eMMC 读写速度远不如 SSD，又没有散热风扇。**现代基于 Electron / Chromium 套壳的桌面应用**（如新版 B 站客户端、新版桌面聊天软件）、安卓模拟器（如前任装在里面的 MuMu 5.30）和大型 3D 游戏都会把 CPU 和内存拉满直接卡死。
- **合理的使用定位**：本地看漫画/PDF/电子书、轻量播放器看本地视频、轻量 Galgame / Unity / Ren'Py 小体量文字游戏、浏览器低画质网页、或者作为远程 SSH/终端副屏小主机；如果专门看流媒体视频，切进双系统里的原生安卓调用硬件解码，往往比在 Win10 下跑 Electron 客户端更顺。

---

## 三、怎么连进去：在 Win10 1607 上打通 SSH 的两次踩坑

最开始打算用系统自带的方式把 SSH 开起来，让 Ubuntu 电脑可以直接连过去操作。但对照照片一看版本是 **`1607`（Build 14393.0）**——微软直到 Win10 `1803/1809` 才把 `OpenSSH.Server~~~~0.0.1.0` 做成系统内置可选功能，1607 上根本没有这个能力包；同时 1607 自带的老 Edge 和 PowerShell 5.1 默认 TLS 协议老，直接从平板访问 GitHub 拉包容易在 SSL 握手或网络上翻车。

于是方案改成：**由 Ubuntu 主力机（`192.168.1.5`）用 `curl` 代下微软开源包 [`PowerShell/Win32-OpenSSH`](https://github.com/PowerShell/Win32-OpenSSH)，在临时目录起一个局域网 Python HTTP 服务（`8765` 端口），同时放行 `ufw` 局域网规则并生成一对临时 Ed25519 公私钥，平板只访问局域网下载并管理员运行批处理 `install_ssh.bat`。** 过程中接连踩了两个坑才彻底跑通。

### 3.1 第一次踩坑：OpenSSH v9.8 在 1607 上遇到 `268435456` 权限报错拒启

第一版包用的是当时最新的 **`v9.8.3.0p2-Preview`**。在平板管理员 `cmd` 里执行 `install_ssh.bat` 后，服务确实装上了，但最后一步 `Start-Service sshd` 直接失败，控制台红白报错两条：

![第一版 OpenSSH v9.8 报错实拍：268435456 FileSystemRights 异常与 FixHostFilePermissions 传参错误](../../assets/mipad2-09-openssh-v98-acl-fail.jpg)

拆开看原因有两条：
1. **`.NET 4.6` 遇到 `CREATOR OWNER` 权限值炸了**：`C:\ProgramData\ssh` 创建时从 `C:\ProgramData` 继承了 `CREATOR OWNER` 权限（内部掩码 `268435456`，即 `GENERIC_ALL`）。包里自带的 `OpenSSHUtils.psm1` 在移除继承并清理多余 ACE 时，调用 5 参数的 `FileSystemAccessRule` 构造函数，被 Win10 1607 上的 .NET 4.6 直接拒绝（`对于类型 FileSystemRights 的此种用法，值“268435456”无效`），导致目录权限修到一半中断，触发了 OpenSSH `v9.4+` 严格安全校验拒绝启动 `sshd`（系统日志随后也记录了一笔 `Service Control Manager 7034` 意外停止）。
2. **`-File` 传参类型转换失败**：`powershell.exe -File FixHostFilePermissions.ps1 -Confirm:$false` 会把 `$false` 当字符串 `"False"` 传给 `[SwitchParameter]`，报错无法转换类型。

**修法**：更新服务端 `setup.ps1`——在调用 `install-sshd.ps1` **之前和之后**，直接用系统原生的 `icacls` 按语言无关的 SID（`SYSTEM` `*S-1-5-18`、`Builtin\Administrators` `*S-1-5-32-544`、`Authenticated Users` `*S-1-5-11`）先 `/setowner` 再 `/reset` 再 `/inheritance:r /grant`，彻底清掉 `CREATOR OWNER`；同时改用 PowerShell 内部直接 `& .\FixHostFilePermissions.ps1 -Confirm:$false` 传布尔开关。平板重跑一遍后，服务端日志收到：

```text
[23:40:51] CALLBACK from 192.168.1.7: {'status': 'ok', 'user': 'Administrator', 'whoami': '私人电脑\\administrator', 'ips': '192.168.1.7', 'detail': 'sshd running'}
```

### 3.2 第二次踩坑：宿舍断电切热点 + v9.8 握手在 `KEXINIT` 被重置

服务刚在 `23:40:51` 跑通，刚好碰上宿舍晚上断电断网，还没来得及连第一条 `ssh` 命令，ARP 探测 `192.168.1.7` 就变成了 `FAILED`。随即把电脑和平板一起连上手机热点（平板分到 `172.27.148.102`，电脑分到 `172.27.148.105`），先确认了手机热点没有开客户端隔离。

![宿舍断电后双双切到手机热点，平板 ipconfig 拿到 172.27.148.102](../../assets/mipad2-11-hotspot-ipconfig.jpg)

但拿 `ssh` 一连 `172.27.148.102:22`，立刻被对方断掉：

```text
debug1: Remote protocol version 2.0, remote software version OpenSSH_for_Windows_9.8 Win32-OpenSSH-GitHub
debug1: Authenticating to 172.27.148.102:22 as 'Administrator'
debug1: SSH2_MSG_KEXINIT sent
Connection reset by 172.27.148.102 port 22
```

就算强制指定 `-o KexAlgorithms=curve25519-sha256` 也同样在 `KEXINIT` 瞬间断线。翻看代码与安装日志，锁定了两个叠加原因：
1. **同盘 `Move-Item` 把 `%TEMP%` 私有权限带进了 `Program Files`**：脚本先把 zip 解压在 `$env:TEMP`（`C:\Users\Administrator\AppData\Local\Temp`），再 `Move-Item` 移动到 `C:\Program Files\OpenSSH`。在 Windows NTFS 同卷移动时，文件会保留原 `%TEMP%` 的 ACL（只有 `SYSTEM` 和当前管理员可读，没有 `Users` / `Authenticated Users` / 降权受限令牌的读取权限）。
2. **`v9.8` 拆分出了 `sshd-session.exe`**：从 OpenSSH 9.8 起，`sshd.exe` 只负责监听，连入后立刻在 `[preauth]` 阶段派生子进程 `sshd-session.exe`（或降权沙盒令牌）读取目录。受限子进程没有权限读带 `%TEMP%` ACL 的 `C:\Program Files\OpenSSH`，于是握手阶段一拉起就无声崩溃，表现为 `Connection reset`。

**最终打通**：
- 宿主机把包换成无拆分子进程的单体版 **`Win32-OpenSSH v9.5.0.0p1-Beta`**（先用 Python 脚本检查 PE 导入表确认 `sshd.exe` 与 `libcrypto.dll` 无 Win10 1809+ 独占静态依赖）；
- 修改 `setup.ps1` 改用 `Copy-Item` 进新建的 `C:\Program Files\OpenSSH` 后执行 `icacls ... /reset /T /C` 恢复正常 `Program Files` 继承权限；
- 脚本末尾加上本机握手自检 `ssh-keyscan.exe -T 5 -p 22 127.0.0.1`，确认能完成协议握手才回报成功。

平板重新跑完新版后，`23:49:13` 收到 `sshd running & handshake ok`，紧接着从 Ubuntu 执行 `ssh -i .../mipad_key Administrator@172.27.148.102` 一次性登入，随后立即停掉宿主机 `server.py` 并删掉 `ufw` 临时放行的 `8765` 规则。

![切换 Win32-OpenSSH v9.5 并修复目录权限后，成功启动并连通](../../assets/mipad2-10-openssh-v95-success.jpg)

---

## 四、底层验机与现状盘点：连进去之后翻出了什么

因为 Win10 默认命令行走 GBK 且 `cmd.exe` 单行参数受 `8191` 字符限制（第一次直接用 `-EncodedCommand` 传大脚本就报了 `命令行太长`），后面所有探测与清理都改成**把 UTF-8 PowerShell 脚本编码成 Base64，通过 SSH 的 `stdin` 管道喂给平板解码执行**，既不受长度限制也不出中文乱码。

### 4.1 硬件真伪、健康度与“能查和不能查”的边界

| 验机项 | 实测命令/接口读数 | 真实结论与边界说明 |
| --- | --- | --- |
| 主板与 BIOS | `Win32_BIOS`：`MIPad-P4.X64.0043.R03.1603071414`，`SerialNumber: A3P4****1924`；`Win32_BaseBoard`：`Version: 4` | 小米平板 2 平台，序列号尾段与板载闪存一致（已脱敏） |
| 内存真伪 | `Win32_PhysicalMemory` 两槽各 `2 GB SK hynix 1600 MHz`；`TotalVisibleMemorySize: 3.93 GB` | **真 4GB 双通道物理内存**（非注册表/SMBIOS 假显） |
| 闪存健康度 | `Get-PhysicalDisk`：`VID:11 064G70 SSD SD Healthy OK`，`58.24 GiB`；`StorageReliabilityCounter` `Wear: 0`、`PowerOnHours` 空 | 系统层状态 `Healthy`，但通用 SD/eMMC 驱动**不上报实际磨损百分比与通电小时数**（`Wear: 0` 不代表全新） |
| 电池容量 | `powercfg /batteryreport` 报 `无法加载电源效率诊断库(energy.dll)`；`root\wmi` `BatteryFullChargedCapacity` 读出 **`20736` mWh**，`RemainingCapacity: 15299 mWh`（75%），`Voltage: 3972 mV`，空载放电 `2761 mW`；`CycleCount: 0` | 电量计读数还有约 `20.74 Wh`（对 2015–2016 年平板属不错水平）；固件未向 WMI 上报设计容量与循环数（`0` 不代表零循环） |
| 温度与稳定性 | `MSAcpi_ThermalZoneTemperature`: **`32.6 °C`**；全量 `System` 日志 `BugCheck / WHEA / disk / Ntfs / Kernel-Power` 错误数为 **`0`** | 整机偏凉且无暗病蓝屏或磁盘掉盘历史（仅有无害 `DCOM 10016`、`HpSvc %%126` 精简残留服务报错和 `UMDF 10101`） |
| 设备管理器报错 | 仅 2 项：`ROOT\DISPLAY\0000`（Error `28` 未装驱动）、`Camera Sensor OV5693`（`ACPI\INT33BE\1`，Error `10` 无法启动）；其余含后摄 `T4KA3`、触屏、5 组传感器、Wi-Fi、蓝牙、声卡均 `OK` | `ROOT\DISPLAY\0000` 是虚拟屏残余；`OV5693` 经查驱动版本已被盖成 `2018` 错版 |

**这里有两件软件测不到的事**：① 电池有没有轻微鼓包、从满电用到 20% 会不会突然跳电，以及屏幕泛黄、亮点和边缘十指触控，必须肉眼和手摸复核；② 要一秒区分前摄 `OV5693` 是驱动搞坏还是硬件排线断了，最稳的方法是切进双系统安卓里打开相机测前置——安卓正常就说明硬件完好。

### 4.2 C 盘空间与前任遗留大起底

接手时 C 盘 `43.93 GB` 里已经占了 `34.26 GB`，全量遍历后揪出了下面这些占用大户和幽灵残留：

| 类别 | 具体对象与实测占用 | 来源与时间线索 |
| --- | --- | --- |
| 前任下载大户 | `C:\迅雷下载`：**`17,238.3 MB`（约 `16.83 GB`）** | 2022/10–2023/2 留下的 5 款 R18 游戏和 2 个 `.torrent` |
| 模拟器与共享盘 | `C:\Program Files\Netease`（`5,985 MB`，MuMu 5.30.1.3586）+ `MuMuVMMVbox`（`64.3 MB`）+ `Documents\MuMu共享文件夹`（`42.5 MB`，含漫画阅读 apk）+ `AppData\Local\MuMuPlayer`（`6.6 MB`） | 2024–2025 安装；开机常驻 `MuMuNxMain`/`MuMuNxService`/`MuMuRemoteBackend`/`MuMuRemoteService` 和内核驱动 `MuMuVMMDrv`，白吃约 `250 MB` 内存 |
| 下载目录杂项 | `C:\Users\Administrator\Downloads`：**`782.3 MB`** | `bili_win-install.exe`（`200.4 MB`，12-11 自装）、今天装 SSH 的 `install_ssh*.bat`；商家送的 `Clash.for.Windows-0.20.16.4-*` 便携代理版与 `103.8 MB` `.zip`；前任漫画 `[DATE] 同居する粘液...`（`221.5 MB`，2023/11） |
| 绿色版 WPS | `C:\office6`（`379.3 MB`）+ `ProgramData\Kingsoft` + `Documents\KingsoftData` + 服务 `wpscloudsvr` | 2022/9 写入；桌面留 3 个快捷方式 |
| 刚装又卡掉的 B 站 | `C:\Program Files\bilibili`（`301.8 MB`）+ `AppData\Roaming\bilibili`（`204.4 MB`） | 12-11 刚装的 `1.21.1` 版，在 Atom 上卡到没法用 |
| 360 / 2345 / 鲁大师 / Chrome / 迅雷残留 | `C:\360Downloads`（`169.5 MB`）、`C:\360驱动大师目录`（`106.7 MB`）、`ProgramData\Thunder Network`（`136.2 MB`）、`AppData\Local\Temp`（`87.7 MB`）、`360/2345/Tencent/Google/kdesk/QNWallpaper/webhelper-4472` 等 20 多个空/残余目录；失效开机项 `ComputerZ-Tray`（指向不存在的 `D:\程序\ludashi\`）、`qbclipboard`、`GoogleChromeAutoLaunch`；失效服务 `gupdate`/`gupdatem`；6 个 Chrome 幽灵网页应用卸载项 | **时间线破案**：`C:\360驱动大师目录` 里有 2025/9/13 `21:49:37` 备份的 `Camera Sensor OV5693_1.0.2.5_12-7-2015_10.0_x64.zip`，紧接着 `21:49:40` 下载了 `intel_Camera_30.15063.6082.4_w1064.zip`——装错版把前摄盖坏的凶手就在这儿 |
| 其他系统/基础件 | `C:\Windows切换文件`（`22.2 MB`）、`C:\Program Files\KMSpico`（`21.9 MB` + `Service KMSELDI` + 计划任务 `AutoPico Daily Restart`）、`WinRAR 6.11` | 双系统切安卓与 KMS 激活工具，必须保留 |

其中 **`C:\迅雷下载`（`17,238.3 MB`）** 里 5 款游戏的明细如下：

| 文件夹 / 文件名 | 大小 | 时间 | 内容物 |
| --- | --- | --- | --- |
| `もっと！孕ませ！炎のおっぱい異世界おっぱいメイド学園！` | `7,899.0 MB` | 2023/2/25 | Kirikiri 引擎 Galgame |
| `もっと！孕ませ！炎のおっぱい異世界超エロサキュバス学園！` | `7,082.1 MB` | 2023/2/11 | 同系列另一作 Galgame |
| `新建文件夹` | `1,283.9 MB` | 2023/2/11 | Ren'Py 游戏 `HotSteamyKnights.exe` |
| `2781268434` | `618.5 MB` | 2023/2/24 | Ren'Py 游戏 `BV_ZH.exe` |
| `otomi-games.com_WB8K2D9C` | `354.8 MB` | 2022/10/3 | 内含子目录 `Harem of Nurses`（`354.7 MB` Unity 游戏）与 `.torrent`/`.url` |
| 2 个零散 `.torrent` 文件 | `0.05 MB` | 2022/10/3 | 种子索引文件 |

---

## 五、分步清理、救活前摄与最终整理（如何动手）

因为 C 盘东西杂、有些还得留着试玩或保留备份，没有一股脑全删，而是按确认节奏分了六步推进：

### 5.1 第一轮：删掉 360/2345/鲁大师/Chrome 幽灵残留 + 卸载 B 站与 WPS

先清理最明确的三块：
1. **静默卸载哔哩哔哩**：确认 `卸载哔哩哔哩.exe` 是 NSIS 安装包后带 `/S` 参数静默运行，清掉本体、`AppData`、`Public\Desktop\哔哩哔哩.lnk`、开始菜单与 `Downloads\bili_win-install.exe`。第一遍删 `AppData\Roaming\bilibili` 时遇到卸载器同步删除引发的竞态报错（`未能找到文件“07f223e2d8416a1c_0”`），复查已清净。
2. **拆掉绿色版 WPS Office**：停并删掉残缺服务 `wpscloudsvr`，对 `C:\office6\qingshellext64.dll` 与 `qingshellext.dll` 先 `regsvr32 /u /s` 反注册，再删 `C:\office6`、`ProgramData\Kingsoft`、`Documents\KingsoftData`、桌面 3 个快捷方式和 `Kingsoft` 注册表项。
3. **扫光流氓软件残留**：删掉 `C:\360Downloads`、`C:\2345Downloads`、`2345Soft`、`chrome_url_fetcher_*`、`kdesk`、`QNWallpaper`、`webhelper-4472` 及 `AppData` 下二十余个 `2345*`/`360*`/`lds`/`ludashi`/`lockhomepage`/`YouXiGuanJia`/`ttmpdll` 目录，注销 `\ComputerZ-Tray` 计划任务、清理 3 条失效自启项、删掉 `gupdate`/`gupdatem` 服务以及 `HKCU\...\Uninstall` 下 6 个幽灵 Chrome 网页应用项。

这一步过后，C 盘可用空间从 `9.664 GB` 升到 **`12.176 GB`**（释放 **`2.512 GB`**）。

### 5.2 第二轮：拉起前任游戏逐一验看，只留 1 款迁入 `C:\Games\`

删 `C:\迅雷下载` 之前先看看里面几个小体量游戏到底是什么。由于 SSH 跑在后台 `Session 0`，直接 `Start-Process` 启动 `.exe` 在平板屏幕上看不到界面，做法是在 SSH 里注册一个 **`Interactive` 交互式一次性计划任务**，指定当前登录账户（`私人电脑\Administrator`），把游戏投进桌面 `Session 1` 拉起来（第一次传简写 `'Administrator'` 没拉起来，改成 `[WindowsIdentity]::GetCurrent().Name` 全名后稳定拉起）：
- 依次拉起试看了 `HotSteamyKnights.exe`（PID `5608`）、`BV_ZH.exe`（PID `5408`）、`Harem of Nurses.exe`（PID `1056`）。
- 最后决定只留下 Unity 游戏 `Harem of Nurses`：在根目录建好 `C:\Games\`，把 `Harem of Nurses\`（`354.7 MB`）完整迁到 `C:\Games\Harem of Nurses\`（外层的 `.torrent` 没带过去），再把另外 4 个游戏目录和种子连同空掉的 `C:\迅雷下载` 全部删除。

这一步直接腾出了 **`16.494 GB`**，C 盘可用空间跃升至 **`28.678 GB`**。

### 5.3 第三轮：强拆 MuMu 守护进程树与内核驱动，清掉迅雷影音

接下来一口气清理 MuMu 模拟器 5.30 和迅雷影音：
- 先清理 `Thunder Network`、`XmpCache`、`迅雷云盘`、`AppData` 与注册表里的迅雷影音残余（`XmpUninstall.exe` 本体早已不在）。
- 调起 MuMu 自带的 NSIS `uninstall.exe /S` 后，第一遍只释放了 `2.673 GB`，目录还留着 `3,525.4 MB`，日志报两个错：`对路径“devcon.exe”的访问被拒绝` 与 `MuMuVMMVbox 正由另一进程使用`。
- 排查发现是 **`MumuRemoteHealthd.exe`（PID `6524`）** 一直在后台看门狗式拉起 `MuMuRemoteBackend.exe` 和 `MuMuRemoteService`（PID `612`），锁住了 `nx_main` 目录；外加内核驱动 **`MuMuVMMDrv`**（`StartMode: System`）仍在加载中。
- 用 `sc.exe config MuMuRemoteService start= disabled` + `taskkill.exe /F /T /IM ...` 连进程树一起端掉，再 `sc.exe delete` 删掉 `MuMuRemoteService` 和内核驱动 `MuMuVMMDrv`，随后顺利删掉剩下的 `3.53 GB` 虚拟机镜像目录。

这一步累计腾出 **`6.118 GB`**，C 盘可用来到 **`34.790 GB`**，系统空余内存也从 `2.14 GB` 涨到 **`2.75 GB`**（残留服务和驱动数均核验为 `0`）。

### 5.4 第四轮：根目录规范整理（`Comic` / `Clash` / `Drivers`）与清空下载目录

按照把常用东西都归拢到 C 盘根目录的习惯，做了三处搬迁与精简：
1. **漫画 → `C:\Comic\`**：把 `[DATE] 同居する粘液 第1-11話  [Chinese] [洨五組] [Digital]`（`221.5 MB`）从 `Downloads` 移入 `C:\Comic\`。
2. **代理工具 Clash → `C:\Clash\`**：把商家留的便携版代理软件移出下载目录。这里遇到一个小波折——外层文件夹叫 `Clash.for.Windows-0.20.16.4-<梯子后缀>`，但里面嵌套的那一层文件夹名字少了个 `.4`，叫 **`Clash.for.Windows-0.20.16-<梯子后缀>`**，导致第一遍按固定名字拼接路径时直接跳过了，检查验证输出时才发现 `Downloads` 里还在。随后改成动态抓取内层子目录，成功迁进 `C:\Clash\`，并同步修改桌面 `Clash for Windows.exe - 快捷方式.lnk` 的 `TargetPath` 和 `WorkingDirectory` 指向 `C:\Clash\Clash for Windows.exe`。
3. **驱动 → `C:\Drivers\`**：拆解 `C:\360驱动大师目录`（`106.7 MB`）后删掉原 360 文件夹，在 `C:\Drivers\` 下分两档留存：
   - `2015_原机备份\`（约 `15 MB`）：2015 年全套原机备份（Broadcom 无线 `1.558.14.0`、前摄 `OV5693 1.0.2.5`、Realtek 声卡 `6.2.9600.4366`、DPTF `8.2.10900.330` 及 `.dat`）
   - `现用新版驱动\`（约 `82.6 MB`）：当前正常服役的 Broadcom Wi-Fi `1.558.53.1` 与 Realtek I2S 声卡 `10.0.10586.4486`
   - 删掉搞坏前摄的 `intel_Camera_30.15063.6082.4_w1064.zip` 和未使用的 `intel_dptf_8.7.10200.12510_w1064.zip`。
4. **清空 `Downloads`**：删掉冗余的 `Clash.for.Windows-0.20.16.4-*.zip`（`103.8 MB`）和装 SSH 留下的 `install_ssh.bat`、`install_ssh (1).bat`，`Downloads` 里只剩隐藏的 `desktop.ini`。

### 5.5 隐身桌面 `desktop.ini`、禁用 `Guest`、电源`平衡`、救活前摄与恢复动画

这一轮把所有开关和遗留设备一次调顺：
1. **消除桌面半透明 `desktop.ini`**：把 `HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\Advanced\ShowSuperHidden` 设为 `0`（同时保留 `HideFileExt = 0` 继续显示扩展名），并重启 `explorer.exe` 刷新桌面。
   > **副作用要写清楚**：重新勾回“隐藏受保护的操作系统文件”之后，桌面上那两个 `desktop.ini` 会立刻隐身；但以后如果故意想在资源管理器里直接看到系统盘根目录的 `pagefile.sys`、`swapfile.sys` 或 `$RECYCLE.BIN`，画面里也会跟着隐藏，需要用 PowerShell `-Force` 或临时去文件夹选项里重新取消勾选才能看到。
2. **禁用 `Guest` 与电源改回`平衡`**：执行 `Disable-LocalUser -Name 'Guest'`，确认 `Guest.Enabled = False`；执行 `powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e` 切回`平衡`方案。
3. **清理零碎缓存**：删掉 `AppData\Local\Temp`（`87.7 MB`）、`C:\DUMP0e19.tmp` 和已删那两款 Ren'Py 游戏的旧存档 `AppData\Roaming\RenPy`（`C:\inetpub` 查了里面有 66 个系统 IIS 错误页模板就留着没动）。**C 盘可用空间最终定格在 `34.992 GB / 43.93 GB`**。
4. **卸载 `ROOT\DISPLAY\0000` 并救活前摄 `OV5693`**：
   - 先查 `pnputil /enum-drivers`，发现原厂 2015 版 **`oem20.inf`（`12/07/2015 1.0.2.5`）** 竟然还留在系统驱动库里，旁边躺着错装的 **`oem29.inf`（`03/30/2018 30.15063.6082.4`）**。
   - 因为 Win10 1607 自带的 `pnputil` 还没有 `/remove-device` 参数，在 PowerShell 里嵌入一小段 C# 调用 Windows 原生 `setupapi.dll`（`SetupDiCallClassInstaller(DIF_REMOVE)`）和 `cfgmgr32.dll`（`CM_Reenumerate_DevNode`）：
     1. 用 `pnputil /delete-driver oem29.inf /force` 删掉错版驱动包；
     2. 卸载虚拟残余设备 `ROOT\DISPLAY\0000` 和当前报错的 `ACPI\INT33BE\1`；
     3. 触发硬件重新扫描，系统自动把 `ACPI\INT33BE\1` 绑定回了 `oem20.inf`（`1.0.2.5`）。
   - 重查设备管理器：**`Camera Sensor OV5693` 立即恢复为 `OK`（`ConfigManagerErrorCode: 0`），全机报错设备数清零**。
   - *(注：这里严格标注边界——直接观察到的是设备管理器状态码从 `10` 恢复为 `0` 且驱动切回 `oem20.inf 1.0.2.5`，是否能在相机 App 里正常出图，仍需要在平板屏幕上实际点开“相机”确认一次。)*
5. **开启窗口缩放动画**：查注册表发现 `HKCU:\Control Panel\Desktop\WindowMetrics\MinAnimate` 为 `0`（而 `TaskbarAnimations = 1`、`ClientAreaAnimation = True` 本来就开着）。把 `MinAnimate` 改成 `1`，再通过一次性交互任务在 `Session 1` 里调用 `SystemParametersInfo(SPI_SETANIMATION=0x0049, ..., SPIF_UPDATEINIFILE | SPIF_SENDCHANGE=3)` 实时生效，并取回同一次运行的三组验证信号：

```text
Session1 Result: Set=True Get=True iMinAnimate=1
Registry MinAnimate: 1
```

最终收拾完的平板桌面只剩 `此电脑`、`回收站`、`安卓`、`Clash for Windows`、`Microsoft Edge`、`WinRAR` 这 6 个图标：

![清理与目录整理完毕后的平板桌面实拍：桌面 desktop.ini 已隐藏，只留 6 个清爽图标](../../assets/mipad2-13-final-clean-desktop.jpg)

### 5.6 平板无密码 + 本机 Workspace 归档与跨网自动寻址

最后把收尾和长期可用性一次配齐：
1. **平板本地改回无密码，SSH 继续走私钥免密**：运行 `net user Administrator ""` 清空密码后，确认 `PasswordRequired : False`；紧接着从 Ubuntu 拿私钥再连 `192.168.1.7` 验证，返回 `EMPTY_PWD_KEY_AUTH_OK`。
   > **副作用要写清楚**：本地设为无密码后，任何拿到平板机身并点亮屏幕的人都能直接进入桌面；远程端靠 Win32-OpenSSH 默认的 `PermitEmptyPasswords no` 挡住空密码爆破，只认私钥 `mipad2_key`——如果将来不小心把 `mipad2_key` 删了，就需要自己在平板管理员 CMD 里重设临时密码或再跑一遍局域网部署脚本重新写入新公钥。
2. **宿主机 Workspace 归档**：把对话过程里所有有效资产统一收进 `/home/eryuemu/workspace/mipad2-win10/`（沿用同目录下 `ufi103s-debian`、`gauguin-linux` 的命名习惯），同时彻底删掉临时的 `scratch` 目录：
   - `README.md`：完整硬件档案、C 盘规划、跨设备/多 AI 接入说明
   - `connect.sh`：免密直连脚本（默认读 `.last_ip` 或 `192.168.1.7`，连不上自动按物理网卡私网 `/24` 并发探测 `22` 端口并匹配平板固定 MAC `74:23:44:**:**:88`；模拟默认 IP 不可达测试 **`0.77` 秒**精确找回 `192.168.1.7`）
   - `ssh/mipad2_key`、`ssh/mipad2_key.pub`、`ssh/known_hosts`（指纹也收在项目目录里，不污染 `~/.ssh`）
   - `openssh-setup/`：存放 `OpenSSH-Win64.zip`（`v9.5`）和改写成**自动读取当前 `Host` 头与 `mipad2_key.pub`** 的 `server.py`、`setup.ps1`、`install_ssh.bat`、`index.html`（已通过 `py_compile` 检查并清掉 `__pycache__`）。
   > **`connect.sh` 自动寻址的副作用要写清楚**：它依赖平板 Broadcom 网卡的固定 MAC（文中以 `74:23:44:**:**:88` 脱敏示例，实际脚本写真实 MAC），且为了防止扫到学校大内网，只会在当前物理网卡的 `/24` 网段内探测 `22` 端口；如果换到跨 VLAN 的校园网、或者平板息屏进 `S0` 待机断开了 Wi-Fi，自动寻址就会扫不到，需要先点亮平板屏幕或手动传 `./connect.sh <IP>`。

---

## 六、补充问答（Q1–Q11）

### Q1：为什么这台 Win10 1607 不能用 `Add-WindowsCapability` 装系统自带 OpenSSH？
Win10 `1607`（Build `14393.0`）发布于 2016 年，当时微软还没有把 OpenSSH 作为“Windows 可选功能（FoD）”内置进系统镜像（这项功能到 Win10 `1803/1809` 才正式加入）；再加上第三方魔改精简镜像往往把组件更新通道和 Windows Update（`wuauserv`）也一起关了，只能手动从 `PowerShell/Win32-OpenSSH` 下载绿色发行包安装。

### Q2：为什么 `Harem of Nurses` 外层的 `.torrent` 文件不用跟着一起迁进 `C:\Games`？
查看原目录时结构是两层：外层包装文件夹 `otomi-games.com_WB8K2D9C\` 里面并排躺着游戏子目录 `Harem of Nurses\`（`354.7 MB`，里面已经包含 `Harem of Nurses.exe`、`Harem of Nurses_Data`、`UnityPlayer.dll` 和 `MonoBleedingEdge`）以及一个 `0.03 MB` 的 `.torrent` 文件。`.torrent` 只是当年用迅雷下载这个资源时的 BT 种子索引文件，就像“提货单”；货已经全部提进 `Harem of Nurses\` 里了，游戏运行完全不读取 `.torrent`，只迁游戏本体最干净。

### Q3：什么是 `Guest` 账户？为什么关掉它不影响使用？
`Guest`（来宾账户）是 Windows 内置的“临时访客账号”，原本给外人借用电脑时登录。正常个人设备默认都是关闭的，但接手时这台系统处于 `Enabled = True` 且无密码状态。对个人平板来说开着一个无密码来宾入口属于多余的本地与共享入口，执行 `Disable-LocalUser Guest` 只是把这扇用不到的门锁上，对当前使用的 `Administrator` 账号、桌面快捷方式、游戏和 Clash 没有任何影响。

### Q4：为什么电源方案要从`高性能`改成`平衡`？游戏会不会变卡？
`高性能`模式会让 CPU 即使在看漫画或待机时也维持较高主频和功耗。对于没有散热风扇的 `Atom x5-Z8500` 平板来说，长期`高性能`不仅更耗电，还会让机身更快积热——一旦触及温控墙，CPU 反而会被迫降频导致游戏掉帧。切回`平衡`后，轻负载时主动降频省电降温，**打开游戏需要算力时依然会自动升到最高频**，不影响游戏峰值表现。

### Q5：`ROOT\DISPLAY\0000` 和前置摄像头 `OV5693` 到底是怎么回事、怎么分辨软硬故障？
- **`ROOT\DISPLAY\0000`（代码 28）**：是之前软件安装过的虚拟显示器/远程显示驱动留下的空壳设备，不是真屏幕问题，卸载即可。
- **`Camera Sensor OV5693`（代码 10）**：后置摄像头 `T4KA3` 用的是原厂 `2015/12/7 (1.0.2.5)` 驱动一切正常，而前置 `OV5693` 在 `2025/9/13` 被 360 驱动大师替换成了 `2018/3/30 (30.15063.6082.4)` 的通用包，丢掉了小米平板 2 Cherry Trail 所需的 `.cpf` 校准配置导致报错。删掉 `oem29.inf` 退回系统库里原本留存的 `oem20.inf (1.0.2.5)` 后状态码立刻变回 `0`。以后再遇到类似传感器打不开，最干脆的排查法就是切一次双系统里的安卓测前摄——安卓正常就能确定不是排线或镜头硬件损坏。

### Q6：`desktop.ini` 是什么？为什么会直接显示在桌面上？
`desktop.ini` 是 Windows 每个系统特殊文件夹里用来记录“本地化中文名称和专属图标”的隐藏配置文件——比如 `Downloads` 能显示成带蓝色箭头的“下载”，靠的就是它，所以不要随便删。它原本带有 `Hidden + System` 属性，正常情况看不见；因为这台机器被人把文件资源管理器里的 **“隐藏受保护的操作系统文件（推荐）”** 取消勾选了（`ShowSuperHidden = 1`），才会把用户桌面和公共桌面里的两个 `desktop.ini` 一起露在桌面上。改回 `ShowSuperHidden = 0` 并刷新资源管理器后就消失了。

### Q7：清理和过程中，主力机上到底下了什么、装了什么？有没有残留？
Ubuntu 主力机上**没有通过 `apt` 或 `pip` 安装任何系统软件**，也没有改个人配置（核对 `~/.ssh/known_hosts` 未写入平板记录）。过程中确实用 `curl` 下载过 `OpenSSH-Win64.zip` 到临时 `scratch` 目录并用 `ufw` 临时放行过 `8765` 端口，但每一步用完都立刻停掉 `server.py` 并删掉了 `ufw` 规则。最后按使用习惯，把所有可复用的脚本与密钥整理归档进了 `/home/eryuemu/workspace/mipad2-win10/`，原来的 `scratch` 目录已经彻底删除。

### Q8：怎么做到平板本地无密码，同时本机和另一台系统的 AI 都能免密 SSH 连进来？
Windows OpenSSH 的两套认证是分开的：**密码登录**默认禁止空密码（`PermitEmptyPasswords no`），而**公私钥登录**（`PubkeyAuthentication yes`）直接走密钥对校验，**不检查 Windows 账户密码是否为空**。所以先借临时密码 `123456` 把公钥写入 `C:\ProgramData\ssh\administrators_authorized_keys`（并锁死 `SYSTEM` 与 `Administrators` 权限），再把密码改回空。这样平板本地免密进桌面，外人用空密码连不进来，而本机用 `ssh/mipad2_key` 可以直接连；另一台电脑或另一个系统上的 AI 只要拷走 `ssh/mipad2_key`，或者把自己的 `.pub` 公钥追加进平板那个文件，一样能免密连入。

### Q9：从宿舍宽带搬回家里 Wi-Fi 或切手机热点，换了局域网还连得上吗？
平板端的 `sshd` 已经设成开机自启，防火墙规则 `OpenSSH-Server-In-TCP` 对专用网络和公用网络全部放行，所以只要电脑和平板连在**同一个新局域网**（家里 Wi-Fi 或手机热点），服务本身不用重配，会变的只有平板分到的新 IP。为此把 `connect.sh` 升级成了自动寻址脚本：默认先尝试 `.last_ip` / `192.168.1.7`，连不上就自动扫描当前物理网卡私网 `/24` 匹配平板固定 MAC（`74:23:44:**:**:88`）找回新 IP。如果家里路由器支持 DHCP 静态地址绑定，也可以直接给这个 MAC 绑死一个固定内网 IP；如果有异地跨公网远程需求，才需要再另装 Tailscale 或 ZeroTier。

### Q10：为什么这台 Win10 打开/缩小应用没有动画？怎么补回来？
查注册表看到，虽然任务栏动画和透明效果都开着，但控制窗口缩放过渡的 `HKCU:\Control Panel\Desktop\WindowMetrics\MinAnimate` 被镜像作者改成了 `0`。把 `MinAnimate` 改回 `1` 并通过交互式会话调用 `SystemParametersInfo(SPI_SETANIMATION=0x0049, ..., 3)` 广播刷新后，最小化/最大化窗口缩放动画就恢复了。当然 Win10 `1607` 本身是 2016 年的系统，没有新版手机系统那种全局非线性弹簧动效，能补回的就是标准桌面窗口过渡动画。

### Q11：这套 SSH 连接两边到底用了什么工具，怎么在后台操作桌面的？
- **Ubuntu 端**：只用了系统自带的 `/usr/bin/ssh`、`ssh-keygen`、`curl`、`python3` 和 `ufw`；
- **平板端**：只装了一个微软官方开源包 `PowerShell/Win32-OpenSSH v9.5.0.0p1-Beta` 到 `C:\Program Files\OpenSSH\`；
- **执行与控屏机制**：命令通过 UTF-8 转 Base64 从 SSH `stdin` 管道灌入，避免 CMD 参数长度上限和 GBK 乱码；而拉起桌面游戏试看或刷新桌面动画这类需要图形界面会话 `Session 1` 的操作，是通过 SSH 在平板临时注册一个 `Interactive` 交互式一次性计划任务投递到桌面执行，跑完立刻注销。

---

## 七、从零照抄能用的实操清单

如果是从零上手一台类似的二手老版 Win10 平板（尤其是 `1803` 以前未内置 OpenSSH 的版本），按下面顺序走（**第 1 步先开服务与放行端口，第 2 步再在平板跑脚本，第 3 步先配密钥再清密码**，顺序不能颠倒）：

1. **宿主机准备并起临时下载站**
   - 把 `Win32-OpenSSH v9.5.0.0p1-Beta` 的 `OpenSSH-Win64.zip` 放进 `/home/eryuemu/workspace/mipad2-win10/openssh-setup/`；
   - 确认私钥 `ssh/mipad2_key` 权限为 `600`；
   - 若宿主机开了 `ufw`，先临时放行局域网 `8765` 端口再起 `python3 server.py`：
     ```bash
     sudo ufw allow from 192.168.1.0/24 to any port 8765 proto tcp
     cd ~/workspace/mipad2-win10/openssh-setup && python3 server.py
     ```
2. **平板端装入并自检 `sshd`（管理员身份）**
   - 平板浏览器打开终端打印出的 `http://<宿主机IP>:8765`，下载 `install_ssh.bat` 以管理员运行（或在管理员 PowerShell 执行 `irm http://<宿主机IP>:8765/s|iex`）；
   - 脚本解压时**务必用复制而非同卷移动**并执行 `icacls "C:\Program Files\OpenSSH" /reset /T /C`，同时先用 `icacls` 按 SID（`*S-1-5-18`、`*S-1-5-32-544`、`*S-1-5-11`）重置 `C:\ProgramData\ssh` 再调用 `install-sshd.ps1`；
   - 看到 `sshd running & handshake ok` 后，立刻关掉宿主机 `server.py` 并删掉 `ufw` 的 `8765` 临时规则。
3. **清密码前先测通密钥，再验收与清理**
   - 确保平板账号在 `administrators_authorized_keys` 已写入公钥且测试 `./connect.sh <平板IP>` 成功，然后才执行 `net user Administrator ""` 清空本地密码并复测免密登入；
   - 清理顺序：先停看门狗进程树（`taskkill /F /T`）与卸载内核驱动（`sc delete`）再删程序目录；先备份/确认驱动包再去重扫替代错版驱动；最后改回 `ShowSuperHidden = 0`、禁用 `Guest`、切回`平衡`电源并按需开启 `MinAnimate = 1`。

---

## 八、命令速查

```bash
# 1. 自动按 MAC 寻址并免密连入平板（同网段宿舍/家里/热点通用）
/home/eryuemu/workspace/mipad2-win10/connect.sh

# 2. 只探测当前平板局域网 IP
/home/eryuemu/workspace/mipad2-win10/connect.sh --find

# 3. 以后若平板重置系统，重新在电脑端开临时局域网下载站
sudo ufw allow from 192.168.1.0/24 to any port 8765 proto tcp
cd /home/eryuemu/workspace/mipad2-win10/openssh-setup && python3 server.py
# 用完收回规则：
sudo ufw delete allow from 192.168.1.0/24 to any port 8765 proto tcp
```

```powershell
# 4. 平板端：手动锁定管理员公钥文件权限（追加新 AI 公钥后必跑）
icacls "C:\ProgramData\ssh\administrators_authorized_keys" /inheritance:r /grant "*S-1-5-18:F" /grant "*S-1-5-32-544:F"

# 5. 平板端：查看全机存在报错的 PnP 设备
Get-CimInstance Win32_PnPEntity | Where-Object { $_.ConfigManagerErrorCode -ne 0 } | Select-Object Name, DeviceID, ConfigManagerErrorCode

# 6. 平板端：切回平衡电源方案并禁用 Guest
powercfg /setactive 381b4222-f694-41f0-9685-ff5bb260df2e
Disable-LocalUser -Name 'Guest'
```

---

## 九、一句话总结

**为了应付宿舍 `23:47` 断电在床上推 Galgame，129.5 元收来一台二手 4G 版 Win10 1607 小米平板 2，绕开老系统 ACL 坑与 `v9.8` 进程拆分坑装进 `Win32-OpenSSH v9.5` 接管之后，验出真双通道 4GB 内存与 0 崩溃稳定硬件底子，清出 `25.32 GB` 前任游戏和模拟器垃圾，退回 2015 原厂 `1.0.2.5` 驱动救活前置摄像头并恢复窗口动画，最后在保留平板本地无密码的前提下，用宿主机归档私钥和按 MAC 自动寻址脚本实现了跨 Wi-Fi/热点的免密随时接入。**
