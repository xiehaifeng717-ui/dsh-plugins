/* Embedded Encyclopedia — 0.0.1 UI preview.
 *
 * A full-page main-panel portal rendered through public Client slots. The
 * preview owns the information architecture, navigation, search, planning
 * maps, source-verification standard, and local reading preferences. It has
 * no Host routes, no network calls, no model calls, and no encyclopedia
 * article text: every topic title below is a build-plan item, not a verified
 * claim. Later releases will publish researched entries with sources.
 */

window.__ModuleLoader__.load({
  id: '@xiehaifeng717-ui/embedded-encyclopedia',
  factory(require) {
    const React = require('react')
    const { useEffect, useMemo, useRef, useState } = React
    const h = React.createElement
    const NS = 'embedded-encyclopedia'
    const PANEL_ID = 'embedded-encyclopedia'
    const STORE_KEY = 'dsh-embedded-encyclopedia.prefs.v1'

    // ---------------------------------------------------------------------
    // Planning data (titles only; no encyclopedia claims in 0.0.1)
    // ---------------------------------------------------------------------

    const CATEGORIES = [
      {
        id: 'basics', icon: 'compass', tone: 'teal',
        title: { zh: '基础概念', en: 'Foundations' },
        summary: {
          zh: '先建立准确的地图：嵌入式是什么、边界在哪、由哪些部分组成。',
          en: 'Start with an accurate map: what embedded systems are, where their boundaries lie, and what they are made of.',
        },
        sourceHint: {
          zh: '优先资料：权威教材与综述、芯片厂商官方文档、标准与行业组织资料。',
          en: 'Preferred: authoritative textbooks and surveys, vendor documentation, standards and industry bodies.',
        },
        topics: [
          { id: 'what-is-embedded', title: { zh: '什么是嵌入式系统？', en: 'What is an embedded system?' } },
          { id: 'embedded-vs-general', title: { zh: '嵌入式与通用计算机的区别', en: 'Embedded systems vs. general-purpose computers' } },
          { id: 'mcu-mpu-soc', title: { zh: 'MCU、MPU、SoC、DSP 与 FPGA 的分工', en: 'MCU, MPU, SoC, DSP, and FPGA' } },
          { id: 'realtime-rtos', title: { zh: '实时性、确定性与 RTOS 的角色', en: 'Real-time behavior, determinism, and the role of an RTOS' } },
        ],
      },
      {
        id: 'industry', icon: 'building', tone: 'amber',
        title: { zh: '产业与企业', en: 'Industry & companies' },
        summary: {
          zh: '看清产业链、公司的业务边界和商业模式，用一手公开资料讲话。',
          en: 'See the value chain, company boundaries, and business models through primary public records.',
        },
        sourceHint: {
          zh: '优先资料：公司官网、年报与招股书、监管公告、行业协会与严谨的市场研究。',
          en: 'Preferred: official sites, annual reports and filings, regulatory notices, industry associations, and rigorous market research.',
        },
        topics: [
          { id: 'value-chain', title: { zh: '嵌入式产业链全景：从 IP 到终端', en: 'The embedded value chain: from IP to end products' } },
          { id: 'mcu-vendors', title: { zh: '全球 MCU 主要厂商与业务版图', en: 'Major MCU vendors and their business landscapes' } },
          { id: 'soc-vendors', title: { zh: '移动、边缘与汽车 SoC 厂商', en: 'Mobile, edge, and automotive SoC vendors' } },
          { id: 'tier1-oem', title: { zh: '汽车 Tier 1 与 OEM 的分工', en: 'Automotive Tier 1s and OEMs' } },
          { id: 'business-reading', title: { zh: '如何用财报与产品线理解一家芯片公司', en: 'Reading a chip company through filings and product lines' } },
        ],
      },
      {
        id: 'chips', icon: 'chip', tone: 'blue',
        title: { zh: '芯片与硬件', en: 'Chips & hardware' },
        summary: {
          zh: '处理器内核、存储、外设、电源、时钟和硬件最小系统。',
          en: 'Processor cores, memory, peripherals, power, clocks, and the minimum hardware system.',
        },
        sourceHint: {
          zh: '优先资料：数据手册、参考手册、勘误表、应用笔记与原厂硬件设计指南。',
          en: 'Preferred: datasheets, reference manuals, errata, application notes, and vendor hardware design guides.',
        },
        topics: [
          { id: 'core-families', title: { zh: 'ARM Cortex-M、RISC-V 与其他内核家族', en: 'ARM Cortex-M, RISC-V, and other core families' } },
          { id: 'memory', title: { zh: 'Flash、SRAM、EEPROM 与外部存储', en: 'Flash, SRAM, EEPROM, and external memory' } },
          { id: 'gpio-interrupt-timer', title: { zh: 'GPIO、中断、定时器与 DMA', en: 'GPIO, interrupts, timers, and DMA' } },
          { id: 'analog-power-clock', title: { zh: 'ADC/DAC、电源、时钟树与低功耗模式', en: 'ADC/DAC, power, clock trees, and low-power modes' } },
          { id: 'board-min-system', title: { zh: '原理图、PCB、最小系统与调试接口', en: 'Schematics, PCBs, minimum systems, and debug ports' } },
        ],
      },
      {
        id: 'modules', icon: 'radio', tone: 'cyan',
        title: { zh: '模块与通信', en: 'Modules & connectivity' },
        summary: {
          zh: '把芯片连成系统：有线、无线、定位与工业通信模块。',
          en: 'Connecting chips into systems: wired, wireless, positioning, and industrial communication.',
        },
        sourceHint: {
          zh: '优先资料：协议标准、芯片与模组数据手册、认证与合规文档、官方应用笔记。',
          en: 'Preferred: protocol standards, chip and module datasheets, certification documents, and official application notes.',
        },
        topics: [
          { id: 'short-range-wireless', title: { zh: 'Wi-Fi、蓝牙、Zigbee、Thread 与 Matter', en: 'Wi-Fi, Bluetooth, Zigbee, Thread, and Matter' } },
          { id: 'cellular-lpwan', title: { zh: '蜂窝通信、NB-IoT、LTE-M 与 LoRa', en: 'Cellular, NB-IoT, LTE-M, and LoRa' } },
          { id: 'industrial-fieldbus', title: { zh: 'CAN、CAN FD、Modbus、CANopen 与工业以太网', en: 'CAN, CAN FD, Modbus, CANopen, and industrial Ethernet' } },
          { id: 'positioning-security', title: { zh: 'GNSS 定位、时间同步、安全启动与 OTA', en: 'GNSS, time sync, secure boot, and OTA' } },
        ],
      },
      {
        id: 'software', icon: 'code', tone: 'violet',
        title: { zh: '软件与工具链', en: 'Software & toolchain' },
        summary: {
          zh: '从裸机、RTOS 到嵌入式 Linux，再到编译器、调试与 CI。',
          en: 'From bare metal and RTOS to embedded Linux, compilers, debuggers, and CI.',
        },
        sourceHint: {
          zh: '优先资料：官方文档、源码仓库、语言与工具规范、版本发布说明。',
          en: 'Preferred: official docs, source repositories, language and tool specifications, and release notes.',
        },
        topics: [
          { id: 'bare-metal-rtos-linux', title: { zh: '裸机、RTOS 与嵌入式 Linux 的边界', en: 'Bare metal, RTOS, and embedded Linux' } },
          { id: 'task-scheduling', title: { zh: '中断、任务、调度与实时性的根本问题', en: 'Interrupts, tasks, scheduling, and determinism' } },
          { id: 'memory-debug', title: { zh: '栈、堆、溢出与常见崩溃分析', en: 'Stacks, heaps, overflows, and crash analysis' } },
          { id: 'build-toolchain', title: { zh: '启动流程、编译器、链接脚本与构建系统', en: 'Boot flow, compilers, linker scripts, and build systems' } },
          { id: 'debug-trace', title: { zh: 'JTAG/SWD、日志、追踪与崩溃定位', en: 'JTAG/SWD, logging, tracing, and crash localization' } },
        ],
      },
      {
        id: 'practice', icon: 'checklist', tone: 'lime',
        title: { zh: '开发常识', en: 'Engineering practice' },
        summary: {
          zh: '能上手、能避坑、能协作的工程方法与检查清单。',
          en: 'Practical methods and checklists for building, debugging, and collaborating.',
        },
        sourceHint: {
          zh: '优先资料：工程手册、厂商应用笔记、安全标准与可复现的实践；经验性内容会明确标注。',
          en: 'Preferred: engineering handbooks, application notes, safety standards, and reproducible practice; experience-based advice is labeled.',
        },
        topics: [
          { id: 'dev-lifecycle', title: { zh: '嵌入式开发流程与角色分工', en: 'The embedded development lifecycle and roles' } },
          { id: 'read-docs', title: { zh: '如何读数据手册、参考手册与勘误', en: 'Reading datasheets, reference manuals, and errata' } },
          { id: 'bringup-checklist', title: { zh: '上电调试与最小系统检查清单', en: 'Power-on bring-up and minimum-system checklist' } },
          { id: 'low-power-reliability', title: { zh: '低功耗设计、可靠性与看门狗', en: 'Low-power design, reliability, and watchdogs' } },
          { id: 'ota-versioning', title: { zh: '固件升级、版本管理与发布', en: 'Firmware updates, versioning, and release' } },
        ],
      },
      {
        id: 'automotive', icon: 'car', tone: 'rose',
        title: { zh: '汽车电子与 AUTOSAR', en: 'Automotive & AUTOSAR' },
        summary: {
          zh: '从电子电气架构到 AUTOSAR Classic / Adaptive 的分层、接口与工具链。',
          en: 'From E/E architecture to AUTOSAR Classic and Adaptive layers, interfaces, and toolchains.',
        },
        sourceHint: {
          zh: '优先资料：AUTOSAR 官方规范、ISO 等标准、OEM/Tier 1 公开技术资料与工具厂商文档。',
          en: 'Preferred: official AUTOSAR specifications, ISO and other standards, public OEM/Tier 1 material, and tool vendor docs.',
        },
        topics: [
          { id: 'ee-architecture', title: { zh: '汽车电子电气架构：分布式 → 域控 → 中央计算', en: 'Automotive E/E architecture: distributed, domain, and central computing' } },
          { id: 'autosar-overview', title: { zh: 'AUTOSAR 是什么：目标、组织与标准体系', en: 'What AUTOSAR is: goals, organization, and standards' } },
          { id: 'classic-architecture', title: { zh: 'AUTOSAR Classic Platform 分层架构', en: 'The AUTOSAR Classic Platform layered architecture' } },
          { id: 'adaptive-soa', title: { zh: 'AUTOSAR Adaptive Platform 与面向服务', en: 'AUTOSAR Adaptive Platform and service orientation' } },
          { id: 'automotive-os', title: { zh: 'OSEK / AUTOSAR OS 与实时性', en: 'OSEK / AUTOSAR OS and real-time behavior' } },
          { id: 'functional-safety', title: { zh: '功能安全、信息安全与法规基础', en: 'Functional safety, cybersecurity, and regulation' } },
        ],
      },
      {
        id: 'learning', icon: 'cap', tone: 'indigo',
        title: { zh: '学习方法与资源', en: 'Learning & resources' },
        summary: {
          zh: '学习路线、读物、公开课与项目的使用方法，而不是资源堆砌。',
          en: 'How to use roadmaps, books, courses, and projects — not just a pile of links.',
        },
        sourceHint: {
          zh: '优先资料：出版社或课程官方页面、作者与维护者资料、可验证的社区评价。',
          en: 'Preferred: official publisher and course pages, author or maintainer material, and verifiable community reviews.',
        },
        topics: [
          { id: 'zero-to-one', title: { zh: '零基础入门路线', en: 'A zero-to-one starter route' } },
          { id: 'stm32-to-rtos', title: { zh: '从 51 / STM32 到 RTOS 的实践顺序', en: 'A practical path from 8-bit MCUs and STM32 to RTOS' } },
          { id: 'reading-papers', title: { zh: '如何读论文、标准与产业报告', en: 'Reading papers, standards, and industry reports' } },
          { id: 'project-to-resume', title: { zh: '如何把项目经历讲清楚', en: 'Presenting project experience clearly' } },
        ],
      },
    ]

    const PATHS = [
      {
        id: 'starter', tone: 'teal', category: 'basics',
        title: { zh: '初识嵌入式：从概念到第一块板', en: 'Meet embedded: from concepts to your first board' },
        desc: {
          zh: '先建立整体地图，知道一个嵌入式系统由什么组成、怎样被开发出来。',
          en: 'Build the big picture first: what makes up an embedded system and how it is built.',
        },
        audience: { zh: '适合刚接触嵌入式的同学', en: 'For newcomers to embedded systems' },
        steps: [
          { zh: '读懂“嵌入式”的边界与典型组成', en: 'Understand the boundaries and typical parts of an embedded system' },
          { zh: '认识 MCU、MPU、SoC、DSP 与 FPGA 的分工', en: 'Meet the roles of MCU, MPU, SoC, DSP, and FPGA' },
          { zh: '了解从需求、原理图到固件的开发流程', en: 'Follow the flow from requirements and schematics to firmware' },
          { zh: '认识最小系统与第一次上电调试的准备', en: 'Learn the minimum system and prepare for a first power-on' },
        ],
      },
      {
        id: 'mcu-rtos', tone: 'blue', category: 'software',
        title: { zh: 'MCU 与 RTOS 实战', en: 'MCU and RTOS in practice' },
        desc: {
          zh: '从裸机到任务调度，把实时性的问题真正想明白、做出来。',
          en: 'From bare metal to task scheduling: understand and practice real-time behavior.',
        },
        audience: { zh: '有一定 C 基础，准备做 MCU 项目', en: 'Some C experience; ready to build MCU projects' },
        steps: [
          { zh: '裸机程序、中断与定时器', en: 'Bare-metal programs, interrupts, and timers' },
          { zh: 'GPIO、通信外设与驱动分层', en: 'GPIO, communication peripherals, and driver layers' },
          { zh: 'RTOS 任务、队列、信号量与优先级', en: 'RTOS tasks, queues, semaphores, and priorities' },
          { zh: '低功耗、看门狗与可靠性调试', en: 'Low power, watchdogs, and reliable debugging' },
        ],
      },
      {
        id: 'embedded-linux', tone: 'violet', category: 'software',
        title: { zh: '嵌入式 Linux 路线', en: 'Embedded Linux route' },
        desc: {
          zh: '从交叉编译到驱动与系统集成，理解 Linux 在嵌入式设备中的位置。',
          en: 'From cross-compilation to drivers and system integration: where Linux fits in an embedded device.',
        },
        audience: { zh: '会 Linux 基础命令，想进入嵌入式 Linux', en: 'Comfortable with Linux basics; moving into embedded Linux' },
        steps: [
          { zh: 'Linux 进程、文件与设备模型复习', en: 'Review Linux processes, files, and the device model' },
          { zh: '交叉编译、构建系统与根文件系统', en: 'Cross-compilation, build systems, and root filesystems' },
          { zh: 'U-Boot、内核与设备树基础', en: 'U-Boot, kernel, and device-tree basics' },
          { zh: '驱动入门、系统集成与部署调试', en: 'Driver basics, system integration, and deployment debugging' },
        ],
      },
      {
        id: 'automotive', tone: 'rose', category: 'automotive',
        title: { zh: '汽车电子与 AUTOSAR', en: 'Automotive electronics and AUTOSAR' },
        desc: {
          zh: '从整车电子电气架构出发，理解 Classic 与 Adaptive 的分工。',
          en: 'Start from vehicle E/E architecture and understand where Classic and Adaptive fit.',
        },
        audience: { zh: '想了解汽车软件方向的开发者', en: 'Developers exploring automotive software' },
        steps: [
          { zh: '汽车电子电气架构与车载网络', en: 'Automotive E/E architecture and in-vehicle networks' },
          { zh: 'AUTOSAR 的组织、规范与工具生态', en: 'AUTOSAR organization, specifications, and tool ecosystem' },
          { zh: 'Classic Platform 分层：BSW / RTE / SWC', en: 'Classic Platform layers: BSW, RTE, and SWC' },
          { zh: 'Adaptive Platform、SOA 与功能安全基础', en: 'Adaptive Platform, SOA, and functional-safety basics' },
        ],
      },
    ]

    const RADAR = [
      {
        id: 'riscv', tone: 'teal',
        tag: { zh: '架构与生态', en: 'Architecture & ecosystem' },
        title: { zh: 'RISC-V 在 MCU 与汽车电子中的真实进展', en: 'RISC-V in MCUs and automotive: how far has it really gone?' },
        question: {
          zh: '从 IP、芯片、工具链到量产，渗透到了哪一步？哪些是产品，哪些还是路线图？',
          en: 'From IP and silicon to toolchains and production: where is it shipping, and what is still a roadmap?',
        },
      },
      {
        id: 'edge-ai', tone: 'violet',
        tag: { zh: '边缘智能', en: 'Edge AI' },
        title: { zh: '边缘 AI 与 TinyML：MCU 上的智能能做什么', en: 'Edge AI and TinyML: what belongs on an MCU?' },
        question: {
          zh: '模型、算力、功耗与应用边界如何匹配？哪些场景在量产中真正成立？',
          en: 'How do models, compute, power, and application limits fit together — and which use cases ship?',
        },
      },
      {
        id: 'zonal-eea', tone: 'amber',
        tag: { zh: '汽车电子', en: 'Automotive electronics' },
        title: { zh: '域控、区域控制与中央计算：EEA 怎样演进', en: 'Domain, zonal, and central computing: how E/E architecture is evolving' },
        question: {
          zh: '电子电气架构变化如何影响芯片、操作系统、AUTOSAR 与供应链？',
          en: 'How do these changes affect chips, operating systems, AUTOSAR, and the supply chain?',
        },
      },
      {
        id: 'adaptive-soa', tone: 'rose',
        tag: { zh: 'AUTOSAR 与软件定义汽车', en: 'AUTOSAR & SDV' },
        title: { zh: 'AUTOSAR Adaptive、SOA 与软件定义汽车', en: 'AUTOSAR Adaptive, SOA, and software-defined vehicles' },
        question: {
          zh: '落地场景与工具链成熟到什么程度？Classic 与 Adaptive 如何共存？',
          en: 'How mature are the use cases and toolchains — and how do Classic and Adaptive coexist?',
        },
      },
      {
        id: 'safety-security', tone: 'lime',
        tag: { zh: '安全与合规', en: 'Safety & security' },
        title: { zh: '功能安全与网络安全：法规如何改变开发流程', en: 'Functional safety and cybersecurity: how rules reshape development' },
        question: {
          zh: '标准要求如何落到架构、工具链、验证与供应链证据上？',
          en: 'How do standards requirements reach architecture, tooling, validation, and supply-chain evidence?',
        },
      },
      {
        id: 'matter-wireless', tone: 'cyan',
        tag: { zh: '连接与生态', en: 'Connectivity & ecosystem' },
        title: { zh: 'Matter、Thread 与低功耗无线：碎片化是否正在收敛', en: 'Matter, Thread, and low-power wireless: is fragmentation converging?' },
        question: {
          zh: '标准统一到了哪一层？芯片、协议栈与认证的真实成本是什么？',
          en: 'Which layer is actually unified — and what do silicon, stacks, and certification really cost?',
        },
      },
      {
        id: 'open-source', tone: 'blue',
        tag: { zh: '开源与供应链', en: 'Open source & supply chain' },
        title: { zh: '开源芯片、开源工具链与供应链重构', en: 'Open-source silicon, toolchains, and supply-chain shifts' },
        question: {
          zh: '开源能走到哪一层？商业模式、验证成本与生态成熟度如何？',
          en: 'How far can open source go — and what about business models, validation cost, and ecosystem maturity?',
        },
      },
    ]

    const STAGES = [
      {
        id: 'upstream', num: '01',
        title: { zh: '上游支撑', en: 'Upstream enablement' },
        desc: { zh: 'IP 核、EDA 工具、晶圆制造与封装测试，为芯片设计提供基础能力。', en: 'IP cores, EDA tools, wafer fabrication, and packaging/testing enable chip design.' },
      },
      {
        id: 'chip-design', num: '02',
        title: { zh: '芯片设计', en: 'Chip design' },
        desc: { zh: 'MCU、MPU、SoC、模拟、电源、存储与通信芯片等产品公司。', en: 'Product companies making MCUs, MPUs, SoCs, analog, power, memory, and connectivity chips.' },
      },
      {
        id: 'modules', num: '03',
        title: { zh: '模组与方案', en: 'Modules & solutions' },
        desc: { zh: '把芯片、射频、天线、电源与软件集成为可直接采用的模组或方案。', en: 'Integrating silicon, RF, antennas, power, and software into deployable modules and solutions.' },
      },
      {
        id: 'software-tools', num: '04',
        title: { zh: '软件与工具链', en: 'Software & tools' },
        desc: { zh: 'RTOS、嵌入式 Linux、中间件、编译器、调试与测试工具。', en: 'RTOS, embedded Linux, middleware, compilers, debug and test tools.' },
      },
      {
        id: 'integration', num: '05',
        title: { zh: '系统集成', en: 'System integration' },
        desc: { zh: 'Tier 1、方案商与系统厂商把芯片和软件变成可量产的子系统或整机。', en: 'Tier 1s, solution providers, and system vendors turn chips and software into producible subsystems or products.' },
      },
      {
        id: 'applications', num: '06',
        title: { zh: '终端应用', en: 'End applications' },
        desc: { zh: '汽车、工业、消费电子、通信、医疗、能源与物联网等应用市场。', en: 'Automotive, industrial, consumer, communications, medical, energy, and IoT markets.' },
      },
    ]

    const TOTAL_TOPICS = CATEGORIES.reduce((count, category) => count + category.topics.length, 0)
    const CATEGORY_BY_ID = new Map(CATEGORIES.map(category => [category.id, category]))
    const DEFAULT_PREFS = { interests: [], readingSize: 'standard' }

    // Every UI string is kept as a zh/en pair so the two dictionaries cannot drift.
    const UI_TEXT = {
      'panel.title': { zh: '嵌入式百科', en: 'Embedded Encyclopedia' },
      'nav.explore': { zh: '探索', en: 'Explore' },
      'nav.home': { zh: '首页', en: 'Home' },
      'nav.library': { zh: '知识库', en: 'Library' },
      'nav.industry': { zh: '产业图谱', en: 'Industry map' },
      'nav.radar': { zh: '技术雷达', en: 'Tech radar' },
      'nav.paths': { zh: '学习路径', en: 'Learning paths' },
      'nav.sources': { zh: '来源标准', en: 'Source standard' },
      'nav.prefs': { zh: '偏好设置', en: 'Preferences' },
      'top.local': { zh: '本地预览', en: 'Local preview' },
      'top.back': { zh: '返回对话', en: 'Back to chat' },
      'top.backTitle': { zh: '返回当前对话', en: 'Return to the current conversation' },
      'search.placeholder': { zh: '搜索规划词条、分区或学习路径…', en: 'Search planned topics, sections, or paths…' },
      'search.clear': { zh: '清除搜索', en: 'Clear search' },
      'search.emptyTitle': { zh: '没有匹配的规划词条', en: 'No matching planned topics' },
      'search.emptyHint': { zh: '0.0.1 只包含选题清单；试试更短的关键词。', en: '0.0.1 only contains a planning list; try a shorter keyword.' },
      'search.type.topic': { zh: '词条', en: 'Topic' },
      'search.type.category': { zh: '分区', en: 'Section' },
      'search.type.path': { zh: '路径', en: 'Path' },
      'search.type.radar': { zh: '议题', en: 'Question' },
      'side.kicker': { zh: '0.0.1 · 界面预览', en: '0.0.1 · UI preview' },
      'side.title': { zh: '内容库尚未开放', en: 'Content library not open yet' },
      'side.text': { zh: '先看看信息架构，再告诉我们下一步先做哪一块。', en: 'Explore the structure first, then tell us which part to build next.' },
      'side.link': { zh: '查看来源规范', en: 'Read the source standard' },
      'home.eyebrow': { zh: '界面预览 · 内容建设中', en: 'UI PREVIEW · CONTENT IN PROGRESS' },
      'home.title': { zh: '把嵌入式世界，一次看懂。', en: 'Embedded systems, mapped clearly.' },
      'home.lead': { zh: '从一颗芯片、一行固件到一辆智能汽车——一个重来源、可交叉验证、持续更新的嵌入式知识库。', en: 'From a chip and a line of firmware to a connected vehicle — a source-first, cross-checked, continuously updated knowledge base for embedded systems.' },
      'home.cta': { zh: '探索知识地图', en: 'Explore the knowledge map' },
      'home.ctaAlt': { zh: '我们如何核验', en: 'How we verify' },
      'home.statCats': { zh: '知识分区', en: 'Sections' },
      'home.statTopics': { zh: '规划词条', en: 'Planned topics' },
      'home.statPaths': { zh: '学习路径', en: 'Learning paths' },
      'home.statPublished': { zh: '已发布词条', en: 'Published entries' },
      'home.sectionStart': { zh: '从哪里开始', en: 'Where to start' },
      'home.sectionStartDesc': { zh: '八个分区，覆盖概念、产业、芯片、模块、软件、常识、汽车电子与学习方法。', en: 'Eight sections covering concepts, industry, chips, modules, software, engineering practice, automotive electronics, and learning.' },
      'home.viewAll': { zh: '查看全部词条', en: 'Browse all topics' },
      'home.sectionTrust': { zh: '可信度不靠“我觉得”', en: 'Trust is built, not asserted' },
      'home.sectionTrustDesc': { zh: '每一条正式内容都要留下来源、时间与核验记录。', en: 'Every published entry must keep its sources, dates, and verification record.' },
      'home.trust1Title': { zh: '多源交叉核验', en: 'Cross-checked from multiple sources' },
      'home.trust1Desc': { zh: '关键事实至少寻找两个相互独立的可靠来源；不一致就如实记录。', en: 'Key facts need at least two independent reliable sources; disagreements are recorded, not hidden.' },
      'home.trust2Title': { zh: '每个结论可追溯', en: 'Every claim traceable' },
      'home.trust2Desc': { zh: '定义、数字、时间点都能回到原始出处，而不是“网上都这么说”。', en: 'Definitions, figures, and dates link back to original sources, not hearsay.' },
      'home.trust3Title': { zh: '时间敏感内容有日期', en: 'Time-sensitive content is dated' },
      'home.trust3Desc': { zh: '市场、公司与技术进展会标注核验时间，过时内容显著提醒。', en: 'Market, company, and technology claims carry a verification date and are flagged when stale.' },
      'home.trustLink': { zh: '阅读来源规范', en: 'Read the source standard' },
      'home.sectionRoad': { zh: '建设路线', en: 'Build roadmap' },
      'home.sectionRoadDesc': { zh: '先把骨架搭稳，再把内容一块块做成可核对的知识。', en: 'Build the structure first, then grow verified knowledge one block at a time.' },
      'home.road1Tag': { zh: '当前', en: 'Current' },
      'home.road1Title': { zh: '0.0.1 界面预览', en: '0.0.1 UI preview' },
      'home.road1Desc': { zh: '信息架构、导航、搜索与阅读偏好', en: 'Information architecture, navigation, search, and reading preferences' },
      'home.road2Tag': { zh: '下一步', en: 'Next' },
      'home.road2Title': { zh: '首批基础词条', en: 'First foundational entries' },
      'home.road2Desc': { zh: '什么是嵌入式、芯片家族与开发常识', en: 'What embedded means, chip families, and engineering basics' },
      'home.road3Tag': { zh: '计划', en: 'Planned' },
      'home.road3Title': { zh: '产业图谱与技术雷达', en: 'Industry map and tech radar' },
      'home.road3Desc': { zh: '公司业务档案、趋势议题与多源证据', en: 'Company profiles, trend questions, and evidence' },
      'home.road4Tag': { zh: '之后', en: 'Later' },
      'home.road4Title': { zh: '学习路径与专题', en: 'Learning paths and deep dives' },
      'home.road4Desc': { zh: '按目标串联词条，形成可执行的阅读路线', en: 'Connect entries into goal-oriented reading routes' },
      'home.disclaimer': { zh: '当前版本是界面预览：所有词条标题都是建设清单，不代表已核实的事实；尚未发布任何百科正文。', en: 'This is a UI preview: every topic title is a planning item, not verified content; no encyclopedia articles have been published yet.' },
      'library.eyebrow': { zh: 'KNOWLEDGE LIBRARY', en: 'KNOWLEDGE LIBRARY' },
      'library.title': { zh: '知识库', en: 'Knowledge library' },
      'library.desc': { zh: '浏览规划中的词条。正式内容只有在完成多源核验后才会发布，并附来源与核验日期。', en: 'Browse the planned topics. Articles publish only after multi-source verification, with sources and a verification date.' },
      'filter.all': { zh: '全部', en: 'All' },
      'library.topicCount': { zh: '{count} 个规划词条', en: '{count} planned topics' },
      'library.searching': { zh: '正在筛选：{query}', en: 'Filtering: {query}' },
      'library.clearSearch': { zh: '清除搜索', en: 'Clear search' },
      'library.emptyTitle': { zh: '没有找到匹配的规划词条', en: 'No planned topics match' },
      'library.emptyDesc': { zh: '试试更短的关键词，或清除搜索查看全部。', en: 'Try a shorter keyword or clear the search to see all topics.' },
      'library.planned': { zh: '规划中', en: 'Planned' },
      'detail.back': { zh: '返回知识库', en: 'Back to library' },
      'detail.badge': { zh: '版式预览 · 未发布', en: 'Layout preview · Unpublished' },
      'detail.notice': { zh: '这是条目版式预览，不是知识内容。正式条目只有在完成多源交叉验证后才会发布。', en: 'This is a layout preview, not article content. Real entries publish only after multi-source cross-checking.' },
      'detail.lead': { zh: '本页展示正式词条的阅读版式；文字与数据将在调研、撰写和核验完成后填入。', en: 'This page shows how a published entry will read. Text and data will be added after research, drafting, and verification.' },
      'detail.s1Title': { zh: '一句话定义', en: 'In one sentence' },
      'detail.s1Body': { zh: '待编写：用中性、准确、可核验的一句话说明它是什么。', en: 'To be written: a neutral, precise, verifiable definition.' },
      'detail.s2Title': { zh: '关键事实', en: 'Key facts' },
      'detail.s2Body': { zh: '待编写：列出核心事实、关键数字与适用边界；每个事实附来源。', en: 'To be written: core facts, key figures, and limits; each fact carries a source.' },
      'detail.s3Title': { zh: '为什么重要', en: 'Why it matters' },
      'detail.s3Body': { zh: '待编写：它解决什么问题，在真实系统中出现在哪里。', en: 'To be written: what problem it solves and where it appears in real systems.' },
      'detail.s4Title': { zh: '容易混淆的概念', en: 'Often confused with' },
      'detail.s4Body': { zh: '待编写：与相邻概念的区别、联系和常见误解。', en: 'To be written: how it differs from adjacent concepts and common misreadings.' },
      'detail.s5Title': { zh: '争议、局限与变化', en: 'Debates, limits, and change' },
      'detail.s5Body': { zh: '待编写：哪些问题仍有分歧，哪些结论有时间敏感性。', en: 'To be written: where disagreement remains and which claims are time-sensitive.' },
      'detail.asideTitle': { zh: '上线前的核验清单', en: 'Verification checklist' },
      'detail.aside1': { zh: '至少两个相互独立的可靠来源', en: 'At least two independent reliable sources' },
      'detail.aside2': { zh: '区分事实、观点与预测', en: 'Separate facts, opinions, and forecasts' },
      'detail.aside3': { zh: '标注时间、版本与适用范围', en: 'Date, version, and scope are stated' },
      'detail.aside4': { zh: '记录来源冲突与处理方式', en: 'Source conflicts are recorded and addressed' },
      'detail.sourceTitle': { zh: '本分区优先资料', en: 'Preferred sources for this section' },
      'detail.placeholder': { zh: '待编写', en: 'To be written' },
      'industry.eyebrow': { zh: 'INDUSTRY MAP · STRUCTURE PREVIEW', en: 'INDUSTRY MAP · STRUCTURE PREVIEW' },
      'industry.title': { zh: '产业图谱', en: 'Industry map' },
      'industry.desc': { zh: '沿着“上游支撑 → 芯片设计 → 模组与方案 → 软件与工具 → 系统集成 → 终端应用”理解谁在做什么、价值在哪里。', en: 'Follow the chain from upstream enablement to chips, modules, software, integration, and end applications to understand who does what and where value sits.' },
      'industry.notice': { zh: '当前仅展示栏目结构与企业档案模板，尚未录入任何公司结论或数据。', en: 'Only the section structure and company profile template are shown; no company conclusions or figures have been added.' },
      'industry.chainTitle': { zh: '产业链的六个观察位置', en: 'Six places to look along the value chain' },
      'industry.templateKicker': { zh: '企业档案模板', en: 'COMPANY PROFILE TEMPLATE' },
      'industry.templateTitle': { zh: '一家公司会怎样被介绍', en: 'How a company will be profiled' },
      'industry.field1': { zh: '公司 / 品牌', en: 'Company / brand' },
      'industry.field2': { zh: '主要业务与边界', en: 'Main business and boundaries' },
      'industry.field3': { zh: '代表产品 / 业务线', en: 'Representative products / lines' },
      'industry.field4': { zh: '最新公开资料（注明日期）', en: 'Latest public materials (dated)' },
      'industry.field5': { zh: '交叉核验来源', en: 'Cross-check sources' },
      'industry.tbd': { zh: '待调研录入', en: 'To be researched' },
      'industry.rulesTitle': { zh: '调研与写作规则', en: 'Research and writing rules' },
      'industry.rule1': { zh: '先界定业务边界，再列产品与品牌；避免把“有产品”写成“做全产业链”。', en: 'Define business boundaries first, then products; do not turn “has a product” into “owns the whole chain”.' },
      'industry.rule2': { zh: '官方资料、财报或招股书、权威行业来源相互核对。', en: 'Cross-check official materials, filings, and authoritative industry sources.' },
      'industry.rule3': { zh: '市占率、营收等数字必须给出年份、口径与来源。', en: 'Market share and revenue figures must state the year, definition, and source.' },
      'industry.rule4': { zh: '宣传口径只能作为“公司声称”，不能当作已验证事实。', en: 'Marketing claims are labeled as company statements, not verified facts.' },
      'industry.cta': { zh: '查看产业分区选题', en: 'Open industry topics' },
      'radar.eyebrow': { zh: 'TECH RADAR · QUESTION POOL', en: 'TECH RADAR · QUESTION POOL' },
      'radar.title': { zh: '技术雷达', en: 'Tech radar' },
      'radar.desc': { zh: '这里先不急着下结论。列出值得追踪的问题，等证据足够时再给出趋势判断。', en: 'No conclusions yet. We list the questions worth tracking and wait for enough evidence before calling a trend.' },
      'radar.notice': { zh: '以下均为候选调研议题，不是已经确认的趋势结论。', en: 'Everything below is a candidate research question, not a confirmed trend.' },
      'radar.status': { zh: '待调研', en: 'To research' },
      'radar.gateTitle': { zh: '趋势判断的发布门槛', en: 'Bar for publishing a trend judgment' },
      'radar.gate1': { zh: '至少两个独立可靠来源，且能说明证据如何得出。', en: 'At least two independent reliable sources, with a clear method.' },
      'radar.gate2': { zh: '明确时间点、适用范围与反例。', en: 'Clear date, scope, and counterexamples.' },
      'radar.gate3': { zh: '区分事实、行业预测与我们的判断。', en: 'Separate facts, forecasts, and our own judgment.' },
      'paths.eyebrow': { zh: 'LEARNING PATHS · PROPOSED', en: 'LEARNING PATHS · PROPOSED' },
      'paths.title': { zh: '学习路径', en: 'Learning paths' },
      'paths.desc': { zh: '把分散的词条串成阅读顺序。路径是学习建议，不是能力认证，也不会替代动手实践。', en: 'Turn scattered topics into reading order. Paths are study suggestions, not certifications, and never replace hands-on practice.' },
      'paths.notice': { zh: '路径与步骤均为规划稿；正式词条上线后，每一步会链接到对应内容。', en: 'Paths and steps are proposed; once entries are published, each step will link to them.' },
      'paths.status': { zh: '规划中', en: 'Planned' },
      'paths.openSection': { zh: '打开相关分区', en: 'Open related section' },
      'sources.eyebrow': { zh: 'SOURCE STANDARD', en: 'SOURCE STANDARD' },
      'sources.title': { zh: '来源标准', en: 'Source standard' },
      'sources.desc': { zh: '一个“全能百科”的可信度，来自它怎样处理不知道、冲突和过时。这里是编辑规范的首版草案。', en: 'An encyclopedia earns trust by how it handles uncertainty, conflict, and staleness. This is the first draft of the editorial standard.' },
      'sources.levelsTitle': { zh: '四级内容状态', en: 'Four content states' },
      'sources.level1Title': { zh: '草稿', en: 'Draft' },
      'sources.level1Desc': { zh: '内部编辑中，不对外展示，也不进入搜索。', en: 'Internal draft; not shown or searchable.' },
      'sources.level2Title': { zh: '单源待复核', en: 'Single-source, pending review' },
      'sources.level2Desc': { zh: '至少有一个可靠来源，但尚未完成交叉验证；不作为已核验条目展示。', en: 'Has at least one reliable source but lacks cross-checking; not shown as verified.' },
      'sources.level3Title': { zh: '已交叉验证', en: 'Cross-verified' },
      'sources.level3Desc': { zh: '两个及以上独立可靠来源一致，关键数字与时间点已标注。', en: 'Two or more independent reliable sources agree; key figures and dates are stated.' },
      'sources.level4Title': { zh: '过期待更新', en: 'Stale, needs refresh' },
      'sources.level4Desc': { zh: '超过时效或关键来源更新，保留阅读但明确提示风险。', en: 'Past its freshness window or contradicted by new material; kept with a clear warning.' },
      'sources.tiersTitle': { zh: '来源分层', en: 'Source tiers' },
      'sources.tierA': { zh: 'A 一手与官方', en: 'A Primary and official' },
      'sources.tierADesc': { zh: '数据手册、参考手册、勘误表、标准原文、官方文档、财报与监管文件。', en: 'Datasheets, reference manuals, errata, standards, official documentation, filings, and regulatory records.' },
      'sources.tierB': { zh: 'B 权威二手', en: 'B Authoritative secondary' },
      'sources.tierBDesc': { zh: '同行评议论文、行业标准组织的说明、专业媒体与严谨的分析报告。', en: 'Peer-reviewed papers, standards-body explanations, specialist media, and rigorous analyst reports.' },
      'sources.tierC': { zh: 'C 线索与讨论', en: 'C Leads and discussion' },
      'sources.tierCDesc': { zh: '厂商博客、白皮书、社区问答与百科。只用来发现线索，不单独支撑关键事实。', en: 'Vendor blogs, white papers, community threads, and wikis: useful for leads, never alone for key facts.' },
      'sources.flowTitle': { zh: '一个词条怎样被核验', en: 'How an entry gets verified' },
      'sources.flow1': { zh: '界定问题与范围', en: 'Define the question and scope' },
      'sources.flow1Desc': { zh: '先写清要回答什么、不回答什么，以及为何现在值得回答。', en: 'State what will and will not be answered, and why it matters now.' },
      'sources.flow2': { zh: '收集一手资料', en: 'Gather primary sources' },
      'sources.flow2Desc': { zh: '优先找原始手册、标准与官方文件，并记录版本和日期。', en: 'Start with original manuals, standards, and official documents; record version and date.' },
      'sources.flow3': { zh: '多源比对', en: 'Compare sources' },
      'sources.flow3Desc': { zh: '核对数字、时间、适用范围，记录冲突而不是抹平。', en: 'Check figures, dates, and scope; record conflicts rather than flattening them.' },
      'sources.flow4': { zh: '撰写并逐条挂来源', en: 'Write with claims tied to sources' },
      'sources.flow4Desc': { zh: '每个事实能追到出处；把推断和不确定明确写出来。', en: 'Every fact traces back to its source; inference and uncertainty are explicit.' },
      'sources.flow5': { zh: '发布后复查', en: 'Revisit after publishing' },
      'sources.flow5Desc': { zh: '时间敏感内容标注核验日期，到期复核或标记过时。', en: 'Time-sensitive content carries a verification date and is refreshed or marked stale.' },
      'sources.entryFieldsTitle': { zh: '正式条目至少包含', en: 'A published entry includes at least' },
      'sources.entryFieldsDesc': { zh: '定义 · 关键事实与数据 · 为什么重要 · 产业或技术位置 · 争议与局限 · 来源列表 · 最后核验日期', en: 'Definition · key facts and figures · why it matters · industry or technical position · debates and limits · source list · last verified date' },
      'prefs.eyebrow': { zh: 'PREFERENCES', en: 'PREFERENCES' },
      'prefs.title': { zh: '偏好设置', en: 'Preferences' },
      'prefs.desc': { zh: '这是本机预览版的界面选项。偏好只保存在此设备的浏览器存储中。', en: 'Local preview options. Preferences stay in this device\'s browser storage.' },
      'prefs.interestsTitle': { zh: '我的关注方向', en: 'My interests' },
      'prefs.interestsDesc': { zh: '选中你更想先看到的方向；首页和知识库会用标记提示，后续也会用来排内容优先级。', en: 'Pick what you want to see first; home and the library mark them, and later they will help prioritize content.' },
      'prefs.interestsHint': { zh: '未选择时展示全部方向。', en: 'With nothing selected, all sections are shown.' },
      'prefs.following': { zh: '已关注', en: 'Following' },
      'prefs.readingTitle': { zh: '阅读字号', en: 'Reading size' },
      'prefs.readingDesc': { zh: '调整百科界面的文字大小；不会改变 DSH 其他页面。', en: 'Adjusts type size only inside the encyclopedia, not elsewhere in DSH.' },
      'prefs.sizeStandard': { zh: '标准', en: 'Standard' },
      'prefs.sizeComfortable': { zh: '舒适', en: 'Comfortable' },
      'prefs.dataTitle': { zh: '本地数据', en: 'Local data' },
      'prefs.dataDesc': { zh: '0.0.1 没有联网请求，也不会把偏好发送给模型。偏好保存在本机 localStorage，清空浏览器数据或点击下方按钮即可重置。', en: '0.0.1 makes no network requests and never sends preferences to a model. Preferences live in local localStorage; clear browser data or use the button below.' },
      'prefs.reset': { zh: '恢复默认偏好', en: 'Reset preferences' },
      'prefs.resetDone': { zh: '已恢复默认偏好', en: 'Preferences reset' },
      'prefs.saved': { zh: '自动保存到本机', en: 'Saved automatically on this device' },
      'foot.left': { zh: '嵌入式百科 · v0.0.1 · 本地界面预览', en: 'Embedded Encyclopedia · v0.0.1 · Local UI preview' },
      'foot.right': { zh: '内容库建设中 · 暂无已发布词条', en: 'Content in progress · No published entries yet' },
    }

    function sanitizePrefs(value) {
      const source = value !== null && typeof value === 'object' ? value : {}
      const seen = new Set()
      const interests = []
      if (Array.isArray(source.interests)) {
        for (const id of source.interests) {
          if (typeof id === 'string' && CATEGORY_BY_ID.has(id) && !seen.has(id)) {
            seen.add(id)
            interests.push(id)
          }
        }
      }
      return {
        interests,
        readingSize: source.readingSize === 'comfortable' ? 'comfortable' : 'standard',
      }
    }

    function readPrefs() {
      try {
        const raw = window.localStorage.getItem(STORE_KEY)
        return raw === null ? sanitizePrefs(DEFAULT_PREFS) : sanitizePrefs(JSON.parse(raw))
      } catch {
        return sanitizePrefs(DEFAULT_PREFS)
      }
    }

    const CSS = `
      .ee-app {
        --ee-bg: transparent;
        --ee-bg-2: transparent;
        --ee-bg-soft: rgba(255, 255, 255, .26);
        --ee-main-1: rgba(248, 252, 250, .38);
        --ee-main-2: rgba(240, 247, 244, .24);
        --ee-top-bg: rgba(255, 255, 255, .42);
        --ee-side-bg: rgba(248, 251, 250, .36);
        --ee-surface: rgba(255, 255, 255, .52);
        --ee-surface-2: rgba(255, 255, 255, .34);
        --ee-surface-3: rgba(255, 255, 255, .68);
        --ee-surface-strong: rgba(255, 255, 255, .985);
        --ee-ink: #10201d;
        --ee-ink-2: #3a504b;
        --ee-ink-3: #5f746f;
        --ee-line: rgba(13, 59, 51, .12);
        --ee-line-strong: rgba(13, 59, 51, .22);
        --ee-accent: #0f766e;
        --ee-accent-strong: #0b5c56;
        --ee-accent-soft: rgba(15, 118, 110, .11);
        --ee-accent-ink: #ffffff;
        --ee-glow: rgba(15, 118, 110, .06);
        --ee-hero-1: rgba(7, 58, 52, .82);
        --ee-hero-2: rgba(5, 34, 45, .78);
        --ee-hero-ink: #f1fbf8;
        --ee-hero-muted: rgba(230, 250, 244, .82);
        --ee-hero-line: rgba(196, 247, 235, .25);
        --ee-hero-accent: #5eead4;
        --ee-amber: #b45309;
        --ee-amber-soft: rgba(255, 244, 214, .76);
        --ee-amber-line: rgba(180, 83, 9, .22);
        --ee-shadow: 0 16px 42px rgba(5, 28, 30, .10), inset 0 1px 0 rgba(255, 255, 255, .65);
        --ee-shadow-sm: 0 4px 16px rgba(5, 28, 30, .06), inset 0 1px 0 rgba(255, 255, 255, .52);
        --ee-pin: rgba(196, 247, 235, .62);
        --ee-blur: blur(26px) saturate(1.28);
        box-sizing: border-box;
        height: 100%;
        width: 100%;
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        overflow: hidden;
        position: relative;
        isolation: isolate;
        color: var(--ee-ink);
        font-family: inherit;
        font-size: calc(14px * var(--ee-scale, 1));
        line-height: 1.55;
        text-align: left;
        background: transparent;
        -webkit-font-smoothing: antialiased;
      }
      body[data-ds-dark-theme] .ee-app {
        --ee-bg: transparent;
        --ee-bg-2: transparent;
        --ee-bg-soft: rgba(12, 20, 28, .46);
        --ee-main-1: rgba(7, 14, 23, .22);
        --ee-main-2: rgba(6, 11, 19, .10);
        --ee-top-bg: rgba(8, 15, 25, .38);
        --ee-side-bg: rgba(8, 15, 25, .36);
        --ee-surface: rgba(11, 20, 30, .34);
        --ee-surface-2: rgba(8, 15, 24, .30);
        --ee-surface-3: rgba(255, 255, 255, .09);
        --ee-surface-strong: rgba(12, 21, 30, .985);
        --ee-ink: #f4fbf9;
        --ee-ink-2: #d3e4e0;
        --ee-ink-3: #a8bfba;
        --ee-line: rgba(255, 255, 255, .13);
        --ee-line-strong: rgba(255, 255, 255, .23);
        --ee-accent: #2dd4bf;
        --ee-accent-strong: #9af5ea;
        --ee-accent-soft: rgba(94, 234, 212, .14);
        --ee-accent-ink: #04221f;
        --ee-glow: rgba(103, 232, 249, .05);
        --ee-hero-1: rgba(5, 52, 47, .66);
        --ee-hero-2: rgba(4, 29, 40, .54);
        --ee-hero-ink: #f4fcf9;
        --ee-hero-muted: rgba(230, 250, 244, .82);
        --ee-hero-line: rgba(190, 247, 235, .23);
        --ee-hero-accent: #5eead4;
        --ee-amber: #fbbf24;
        --ee-amber-soft: rgba(251, 191, 36, .12);
        --ee-amber-line: rgba(251, 191, 36, .26);
        --ee-shadow: 0 16px 44px rgba(0, 0, 0, .28), inset 0 1px 0 rgba(255, 255, 255, .10);
        --ee-shadow-sm: 0 4px 16px rgba(0, 0, 0, .12), inset 0 1px 0 rgba(255, 255, 255, .10);
        --ee-pin: rgba(170, 240, 222, .50);
        --ee-blur: blur(26px) saturate(1.35);
      }
      .ee-tone-teal { --ee-cat: #0f766e; --ee-cat-soft: rgba(15, 118, 110, .10); }
      .ee-tone-amber { --ee-cat: #b45309; --ee-cat-soft: rgba(180, 83, 9, .10); }
      .ee-tone-blue { --ee-cat: #1d4ed8; --ee-cat-soft: rgba(29, 78, 216, .09); }
      .ee-tone-cyan { --ee-cat: #0e7490; --ee-cat-soft: rgba(14, 116, 144, .10); }
      .ee-tone-violet { --ee-cat: #6d28d9; --ee-cat-soft: rgba(109, 40, 217, .09); }
      .ee-tone-lime { --ee-cat: #4d7c0f; --ee-cat-soft: rgba(77, 124, 15, .10); }
      .ee-tone-rose { --ee-cat: #be123c; --ee-cat-soft: rgba(190, 18, 60, .09); }
      .ee-tone-indigo { --ee-cat: #4338ca; --ee-cat-soft: rgba(67, 56, 202, .09); }
      body[data-ds-dark-theme] .ee-tone-teal { --ee-cat: #5eead4; --ee-cat-soft: rgba(94, 234, 212, .12); }
      body[data-ds-dark-theme] .ee-tone-amber { --ee-cat: #fbbf24; --ee-cat-soft: rgba(251, 191, 36, .12); }
      body[data-ds-dark-theme] .ee-tone-blue { --ee-cat: #93c5fd; --ee-cat-soft: rgba(147, 197, 253, .12); }
      body[data-ds-dark-theme] .ee-tone-cyan { --ee-cat: #67e8f9; --ee-cat-soft: rgba(103, 232, 249, .12); }
      body[data-ds-dark-theme] .ee-tone-violet { --ee-cat: #c4b5fd; --ee-cat-soft: rgba(196, 181, 253, .12); }
      body[data-ds-dark-theme] .ee-tone-lime { --ee-cat: #bef264; --ee-cat-soft: rgba(190, 242, 100, .11); }
      body[data-ds-dark-theme] .ee-tone-rose { --ee-cat: #fda4af; --ee-cat-soft: rgba(253, 164, 175, .12); }
      body[data-ds-dark-theme] .ee-tone-indigo { --ee-cat: #a5b4fc; --ee-cat-soft: rgba(165, 180, 252, .12); }
      .ee-app *, .ee-app *::before, .ee-app *::after { box-sizing: border-box; }
      .ee-app button, .ee-app input { font: inherit; color: inherit; }
      .ee-app button { cursor: pointer; }
      .ee-app button:focus-visible { outline: 2px solid var(--ee-accent); outline-offset: 2px; }
      .ee-app svg { flex: none; display: block; }

      .ee-top {
        flex: none;
        height: 64px;
        padding: 0 22px;
        display: flex;
        align-items: center;
        gap: 18px;
        border-bottom: 1px solid var(--ee-line);
        background: var(--ee-top-bg);
        -webkit-backdrop-filter: var(--ee-blur);
        backdrop-filter: var(--ee-blur);
        position: relative;
        z-index: 30;
      }
      .ee-brand { display: flex; align-items: center; gap: 10px; flex: none; min-width: 198px; }
      .ee-brand-text { display: flex; flex-direction: column; line-height: 1.15; min-width: 0; }
      .ee-brand-title { font-size: 1.05em; font-weight: 680; letter-spacing: .01em; white-space: nowrap; }
      .ee-brand-sub { margin-top: 3px; font-size: .59em; font-weight: 650; letter-spacing: .13em; color: var(--ee-ink-3); white-space: nowrap; }
      .ee-search-wrap { position: relative; flex: 1; min-width: 0; max-width: 570px; margin: 0 auto; }
      .ee-search {
        display: flex;
        align-items: center;
        gap: 8px;
        height: 38px;
        padding: 0 10px 0 12px;
        border: 1px solid var(--ee-line);
        border-radius: 10px;
        background: var(--ee-surface-2);
        color: var(--ee-ink-3);
        transition: border-color .16s ease, box-shadow .16s ease, background .16s ease;
      }
      .ee-search:focus-within {
        border-color: var(--ee-accent);
        background: var(--ee-surface);
        box-shadow: 0 0 0 3px var(--ee-accent-soft);
        color: var(--ee-ink-2);
      }
      .ee-search-input {
        flex: 1;
        min-width: 0;
        height: 100%;
        border: 0;
        outline: 0;
        background: transparent;
        color: var(--ee-ink);
        font-size: .92em;
      }
      .ee-app .ee-search-input:focus-visible { outline: 0; }
      .ee-search-input::placeholder { color: var(--ee-ink-3); opacity: .9; }
      .ee-kbd {
        flex: none;
        padding: 2px 6px;
        border: 1px solid var(--ee-line);
        border-bottom-color: var(--ee-line-strong);
        border-radius: 5px;
        background: var(--ee-surface);
        color: var(--ee-ink-3);
        font-size: .68em;
        font-weight: 600;
        line-height: 1.4;
        white-space: nowrap;
      }
      .ee-search-clear {
        flex: none;
        width: 24px;
        height: 24px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        border: 0;
        border-radius: 6px;
        background: transparent;
        color: var(--ee-ink-3);
      }
      .ee-search-clear:hover { background: var(--ee-surface-3); color: var(--ee-ink); }
      .ee-search-pop {
        position: absolute;
        top: calc(100% + 8px);
        left: 0;
        right: 0;
        z-index: 50;
        padding: 6px;
        border: 1px solid var(--ee-line-strong);
        border-radius: 13px;
        background: var(--ee-surface-strong);
        -webkit-backdrop-filter: blur(18px) saturate(1.15);
        backdrop-filter: blur(18px) saturate(1.15);
        box-shadow: var(--ee-shadow);
        max-height: 430px;
        overflow-y: auto;
      }
      .ee-search-item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        min-height: 48px;
        padding: 7px 9px;
        border: 0;
        border-radius: 9px;
        background: transparent;
        text-align: left;
        color: var(--ee-ink);
      }
      .ee-search-item:hover, .ee-search-item:focus-visible { background: var(--ee-surface-3); }
      .ee-search-item-glyph {
        width: 30px;
        height: 30px;
        border-radius: 8px;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        flex: none;
        background: var(--ee-cat-soft, var(--ee-accent-soft));
        color: var(--ee-cat, var(--ee-accent-strong));
      }
      .ee-search-item-body { display: flex; flex-direction: column; min-width: 0; flex: 1; gap: 1px; }
      .ee-search-item-title { font-size: .86em; font-weight: 600; line-height: 1.45; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ee-search-item-sub { font-size: .72em; color: var(--ee-ink-3); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ee-search-item-type { flex: none; font-size: .66em; color: var(--ee-ink-3); border: 1px solid var(--ee-line); border-radius: 5px; padding: 1px 6px; }
      .ee-search-empty { padding: 22px 16px; text-align: center; color: var(--ee-ink-2); }
      .ee-search-empty strong { display: block; font-size: .88em; margin-bottom: 4px; color: var(--ee-ink); }
      .ee-search-empty span { display: block; font-size: .76em; color: var(--ee-ink-3); line-height: 1.55; }
      .ee-top-actions { display: flex; align-items: center; gap: 12px; flex: none; margin-left: auto; }
      .ee-local-badge { display: inline-flex; align-items: center; gap: 5px; font-size: .72em; color: var(--ee-ink-3); white-space: nowrap; }
      .ee-back-btn {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 12px;
        border: 1px solid var(--ee-line);
        border-radius: 9px;
        background: var(--ee-surface);
        color: var(--ee-ink-2);
        font-size: .82em;
        font-weight: 500;
        white-space: nowrap;
        transition: background .16s ease, border-color .16s ease, color .16s ease;
      }
      .ee-back-btn:hover { background: var(--ee-surface-3); color: var(--ee-ink); border-color: var(--ee-line-strong); }

      .ee-shell { flex: 1; display: flex; min-height: 0; min-width: 0; }
      .ee-side {
        flex: none;
        width: 220px;
        padding: 20px 14px 16px;
        display: flex;
        flex-direction: column;
        gap: 5px;
        border-right: 1px solid var(--ee-line);
        background: var(--ee-side-bg);
        -webkit-backdrop-filter: var(--ee-blur);
        backdrop-filter: var(--ee-blur);
        overflow-y: auto;
      }
      .ee-side-label { padding: 0 11px 8px; font-size: .64em; font-weight: 650; letter-spacing: .14em; text-transform: uppercase; color: var(--ee-ink-3); }
      .ee-nav { display: flex; flex-direction: column; gap: 3px; }
      .ee-nav-item {
        display: flex;
        align-items: center;
        gap: 10px;
        width: 100%;
        height: 38px;
        padding: 0 11px;
        border: 0;
        border-radius: 9px;
        background: transparent;
        color: var(--ee-ink-2);
        font-size: .9em;
        font-weight: 500;
        text-align: left;
        position: relative;
        transition: background .15s ease, color .15s ease;
      }
      .ee-nav-item:hover { background: var(--ee-surface-3); color: var(--ee-ink); }
      .ee-nav-item.ee-active { background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-weight: 650; }
      .ee-nav-item.ee-active::before { content: ''; position: absolute; left: 0; top: 9px; bottom: 9px; width: 3px; border-radius: 3px; background: var(--ee-accent); }
      .ee-nav-label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      .ee-side-spacer { flex: 1; min-height: 14px; }
      .ee-side-card { padding: 13px; border: 1px solid var(--ee-line); border-radius: 12px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); margin-bottom: 8px; }
      .ee-side-card-kicker { font-size: .62em; font-weight: 650; letter-spacing: .08em; color: var(--ee-accent-strong); margin-bottom: 6px; white-space: nowrap; }
      .ee-side-card-title { font-size: .86em; font-weight: 650; color: var(--ee-ink); margin-bottom: 4px; }
      .ee-side-card-text { margin: 0 0 8px; font-size: .75em; line-height: 1.6; color: var(--ee-ink-2); }
      .ee-side-link { display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: none; color: var(--ee-accent-strong); font-size: .74em; font-weight: 600; }
      .ee-side-link:hover { text-decoration: underline; }
      .ee-settings { margin-top: 2px; }

      .ee-main {
        flex: 1;
        min-width: 0;
        min-height: 0;
        overflow-y: auto;
        container-type: inline-size;
        container-name: ee-main;
        scrollbar-width: thin;
        scrollbar-color: var(--ee-line-strong) transparent;
        background: linear-gradient(180deg, var(--ee-main-1) 0%, var(--ee-main-2) 100%);
        -webkit-backdrop-filter: var(--ee-blur);
        backdrop-filter: var(--ee-blur);
      }
      .ee-main-inner { max-width: 1240px; margin: 0 auto; padding: 30px 36px 36px; min-height: 100%; display: flex; flex-direction: column; }
      .ee-view { display: flex; flex-direction: column; flex: 1; min-width: 0; }
      .ee-foot { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; margin-top: auto; padding-top: 26px; color: var(--ee-ink-3); font-size: .7em; line-height: 1.5; }
      .ee-foot-divider { display: inline-block; width: 3px; height: 3px; border-radius: 50%; background: var(--ee-ink-3); vertical-align: middle; margin: 0 6px; opacity: .7; }

      .ee-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 7px;
        height: 40px;
        padding: 0 16px;
        border: 1px solid transparent;
        border-radius: 10px;
        font-size: .88em;
        font-weight: 600;
        white-space: nowrap;
        transition: background .16s ease, border-color .16s ease, filter .16s ease, transform .16s ease;
      }
      .ee-btn:active { transform: translateY(1px); }
      .ee-btn-primary { background: var(--ee-accent); border-color: var(--ee-accent); color: var(--ee-accent-ink); }
      .ee-btn-secondary { background: var(--ee-surface); border-color: var(--ee-line-strong); color: var(--ee-ink); }
      .ee-btn-secondary:hover { background: var(--ee-surface-3); }
      .ee-hero .ee-btn-primary { background: var(--ee-hero-accent); border-color: transparent; color: #062b27; }
      .ee-hero .ee-btn-primary:hover { filter: brightness(1.06); }
      .ee-hero .ee-btn-ghost { background: rgba(255, 255, 255, .04); border-color: rgba(191, 247, 233, .24); color: var(--ee-hero-ink); }
      .ee-hero .ee-btn-ghost:hover { background: rgba(255, 255, 255, .10); border-color: rgba(191, 247, 233, .36); }
      .ee-text-link { display: inline-flex; align-items: center; gap: 4px; padding: 0; border: 0; background: none; color: var(--ee-accent-strong); font-size: .8em; font-weight: 650; white-space: nowrap; }
      .ee-text-link:hover { text-decoration: underline; }

      .ee-hero {
        position: relative;
        overflow: hidden;
        display: grid;
        grid-template-columns: minmax(0, 1.15fr) minmax(250px, .85fr);
        border-radius: 20px;
        padding: 36px 38px 0;
        border: 1px solid var(--ee-hero-line);
        background: linear-gradient(135deg, var(--ee-hero-1) 0%, var(--ee-hero-2) 100%);
        color: var(--ee-hero-ink);
        box-shadow: 0 18px 46px rgba(4, 30, 28, .22), inset 0 1px 0 rgba(255, 255, 255, .08);
        -webkit-backdrop-filter: var(--ee-blur);
        backdrop-filter: var(--ee-blur);
      }
      .ee-hero::before {
        content: '';
        position: absolute;
        inset: 0;
        z-index: 0;
        pointer-events: none;
        background-image: radial-gradient(circle at 1px 1px, rgba(191, 247, 233, .18) 1px, transparent 0);
        background-size: 22px 22px;
        -webkit-mask-image: linear-gradient(to right, transparent 4%, #000 100%);
        mask-image: linear-gradient(to right, transparent 4%, #000 100%);
        opacity: .55;
      }
      .ee-hero::after {
        content: '';
        position: absolute;
        z-index: 0;
        width: 420px;
        height: 420px;
        right: -120px;
        top: -190px;
        border-radius: 50%;
        background: radial-gradient(circle, rgba(94, 234, 212, .20), transparent 68%);
        pointer-events: none;
      }
      .ee-hero-copy { position: relative; z-index: 2; min-width: 0; padding-bottom: 28px; }
      .ee-eyebrow { display: inline-flex; align-items: center; gap: 8px; margin: 0; font-size: .68em; font-weight: 650; letter-spacing: .13em; text-transform: uppercase; color: var(--ee-hero-accent); }
      .ee-pulse { width: 6px; height: 6px; border-radius: 50%; background: var(--ee-hero-accent); box-shadow: 0 0 0 3px rgba(94, 234, 212, .15); flex: none; }
      .ee-hero-title { margin: 14px 0 12px; font-size: 2.65em; line-height: 1.14; letter-spacing: -.025em; font-weight: 680; color: var(--ee-hero-ink); text-wrap: balance; }
      .ee-hero-lead { max-width: 37em; margin: 0; font-size: 1em; line-height: 1.7; color: var(--ee-hero-muted); }
      .ee-hero-actions { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 24px; }
      .ee-hero-stats {
        grid-column: 1 / -1;
        position: relative;
        z-index: 2;
        display: grid;
        grid-template-columns: repeat(4, minmax(0, 1fr));
        margin: 0 -38px;
        padding: 18px 38px 20px;
        border-top: 1px solid var(--ee-hero-line);
        background: rgba(0, 0, 0, .09);
      }
      .ee-hero-stat { display: flex; flex-direction: column; gap: 2px; padding-left: 18px; border-left: 1px solid var(--ee-hero-line); min-width: 0; }
      .ee-hero-stat:first-child { padding-left: 0; border-left: 0; }
      .ee-stat-num { font-size: 1.5em; line-height: 1.15; font-weight: 650; color: var(--ee-hero-ink); font-variant-numeric: tabular-nums; }
      .ee-stat-label { font-size: .7em; color: var(--ee-hero-muted); line-height: 1.4; }
      .ee-hero-art { position: relative; z-index: 1; min-height: 252px; display: flex; align-items: center; justify-content: center; padding-bottom: 24px; }
      .ee-art-orbit { position: absolute; border: 1px solid var(--ee-hero-line); border-radius: 50%; pointer-events: none; }
      .ee-art-orbit-a { width: 270px; height: 188px; transform: rotate(-18deg); }
      .ee-art-orbit-b { width: 330px; height: 236px; transform: rotate(17deg); opacity: .55; }
      .ee-art-chip {
        position: relative;
        display: flex;
        align-items: center;
        justify-content: center;
        width: 138px;
        height: 138px;
        border-radius: 27px;
        border: 1px solid rgba(191, 247, 233, .36);
        background: radial-gradient(circle at 35% 25%, rgba(94, 234, 212, .22), rgba(6, 39, 45, .54) 62%);
        box-shadow: 0 24px 60px rgba(1, 20, 20, .45), inset 0 1px 0 rgba(255, 255, 255, .12);
        transform: rotate(-4deg);
      }
      .ee-pin-row { position: absolute; display: flex; gap: 8px; }
      .ee-pin-row span { display: block; border-radius: 2px; background: var(--ee-pin); box-shadow: inset 0 1px 0 rgba(255, 255, 255, .2); }
      .ee-pin-top, .ee-pin-bottom { left: 50%; transform: translateX(-50%); }
      .ee-pin-top { top: -17px; }
      .ee-pin-bottom { bottom: -17px; }
      .ee-pin-top span, .ee-pin-bottom span { width: 5px; height: 16px; }
      .ee-pin-left, .ee-pin-right { top: 50%; transform: translateY(-50%); flex-direction: column; }
      .ee-pin-left { left: -17px; }
      .ee-pin-right { right: -17px; }
      .ee-pin-left span, .ee-pin-right span { width: 16px; height: 5px; }
      .ee-art-tag {
        position: absolute;
        padding: 5px 10px;
        border: 1px solid rgba(191, 247, 233, .22);
        border-radius: 8px;
        background: rgba(6, 35, 38, .74);
        color: var(--ee-hero-muted);
        font-size: .66em;
        font-weight: 600;
        letter-spacing: .03em;
        line-height: 1.3;
        white-space: nowrap;
        box-shadow: 0 8px 24px rgba(0, 0, 0, .16);
      }
      .ee-tag-1 { top: 12px; left: 2%; }
      .ee-tag-2 { top: 52px; right: 0; }
      .ee-tag-3 { bottom: 34px; left: 0; }
      .ee-tag-4 { bottom: 12px; right: 8%; }
      .ee-tag-5 { top: 55%; left: -4%; }
      .ee-tag-6 { top: 20%; right: 18%; }

      .ee-section { margin-top: 30px; }
      .ee-section-head { display: flex; align-items: flex-end; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
      .ee-section-head > div { min-width: 0; }
      .ee-kicker { margin: 0 0 5px; font-size: .65em; font-weight: 650; letter-spacing: .13em; text-transform: uppercase; color: var(--ee-accent-strong); }
      .ee-h2 { margin: 0; font-size: 1.4em; line-height: 1.3; letter-spacing: -.015em; font-weight: 670; color: var(--ee-ink); }
      .ee-sub { margin: 5px 0 0; font-size: .86em; line-height: 1.6; color: var(--ee-ink-2); }
      .ee-grid-cats { display: grid; grid-template-columns: repeat(auto-fit, minmax(218px, 1fr)); gap: 12px; }
      .ee-cat-card {
        position: relative;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        min-height: 170px;
        padding: 16px 16px 14px;
        border: 1px solid var(--ee-line);
        border-radius: 14px;
        background: var(--ee-surface);
        color: var(--ee-ink);
        text-align: left;
        box-shadow: var(--ee-shadow-sm);
        transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease;
      }
      .ee-cat-card::before { content: ''; position: absolute; left: 0; top: 0; width: 100%; height: 3px; background: var(--ee-cat); opacity: .72; }
      .ee-cat-card:hover { transform: translateY(-1px); border-color: var(--ee-line-strong); box-shadow: var(--ee-shadow); }
      .ee-cat-top { display: flex; align-items: center; justify-content: space-between; width: 100%; margin-bottom: 11px; }
      .ee-cat-icon { width: 33px; height: 33px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: var(--ee-cat-soft); color: var(--ee-cat); }
      .ee-cat-index { font-size: .66em; font-weight: 600; letter-spacing: .08em; color: var(--ee-ink-3); font-variant-numeric: tabular-nums; }
      .ee-cat-title { margin: 0 0 4px; font-size: 1.02em; font-weight: 650; line-height: 1.4; }
      .ee-cat-desc { margin: 0; flex: 1; font-size: .79em; line-height: 1.58; color: var(--ee-ink-2); }
      .ee-cat-foot { display: flex; align-items: center; justify-content: space-between; width: 100%; margin-top: 12px; color: var(--ee-ink-3); font-size: .72em; gap: 8px; }
      .ee-follow-dot { display: inline-flex; align-items: center; gap: 4px; color: var(--ee-cat); font-weight: 650; }
      .ee-cat-arrow { color: var(--ee-ink-3); transition: transform .16s ease, color .16s ease; }
      .ee-cat-card:hover .ee-cat-arrow { transform: translateX(2px); color: var(--ee-cat); }
      .ee-trust { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1px; border: 1px solid var(--ee-line); border-radius: 14px; overflow: hidden; background: var(--ee-line); }
      .ee-trust-item { display: flex; align-items: flex-start; gap: 12px; padding: 16px 17px; background: var(--ee-surface); }
      .ee-trust-num { flex: none; width: 27px; height: 27px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .7em; font-weight: 650; font-variant-numeric: tabular-nums; }
      .ee-trust-title { margin: 0 0 4px; font-size: .86em; font-weight: 650; line-height: 1.4; color: var(--ee-ink); }
      .ee-trust-desc { margin: 0; font-size: .76em; line-height: 1.58; color: var(--ee-ink-2); }
      .ee-road { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .ee-road-item { padding: 14px; border: 1px solid var(--ee-line); border-radius: 12px; background: var(--ee-surface); }
      .ee-road-item[data-current="true"] { border-color: var(--ee-accent); box-shadow: 0 0 0 3px var(--ee-accent-soft); }
      .ee-road-tag { display: inline-flex; align-items: center; height: 20px; padding: 0 7px; margin-bottom: 8px; border-radius: 999px; background: var(--ee-surface-3); color: var(--ee-ink-3); font-size: .64em; font-weight: 650; }
      .ee-road-item[data-current="true"] .ee-road-tag { background: var(--ee-accent); color: var(--ee-accent-ink); }
      .ee-road-title { margin: 0 0 4px; font-size: .86em; font-weight: 650; line-height: 1.45; color: var(--ee-ink); }
      .ee-road-desc { margin: 0; font-size: .74em; line-height: 1.55; color: var(--ee-ink-2); }
      .ee-disclaimer { margin: 26px 0 0; padding-top: 14px; border-top: 1px solid var(--ee-line); color: var(--ee-ink-3); font-size: .74em; line-height: 1.6; }

      .ee-view-head { max-width: 820px; margin-bottom: 20px; }
      .ee-view-head .ee-kicker { margin-bottom: 6px; }
      .ee-view-head h1 { margin: 0 0 8px; font-size: 1.95em; line-height: 1.22; letter-spacing: -.02em; font-weight: 680; color: var(--ee-ink); }
      .ee-view-head p { margin: 0; font-size: .92em; line-height: 1.7; color: var(--ee-ink-2); }
      .ee-notice { display: flex; align-items: flex-start; gap: 9px; margin: 0 0 18px; padding: 11px 14px; border: 1px solid var(--ee-amber-line); border-radius: 11px; background: var(--ee-amber-soft); color: var(--ee-ink); font-size: .8em; line-height: 1.62; }
      .ee-notice-icon { flex: none; margin-top: 2px; color: var(--ee-amber); }
      .ee-chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0 0 14px; }
      .ee-chip { display: inline-flex; align-items: center; gap: 6px; height: 32px; padding: 0 12px; border: 1px solid var(--ee-line); border-radius: 999px; background: var(--ee-surface); color: var(--ee-ink-2); font-size: .79em; transition: background .15s ease, border-color .15s ease, color .15s ease; }
      .ee-chip:hover { background: var(--ee-surface-3); color: var(--ee-ink); }
      .ee-chip[data-active="true"] { background: var(--ee-accent); border-color: var(--ee-accent); color: var(--ee-accent-ink); font-weight: 600; }
      .ee-chip-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ee-cat, currentColor); flex: none; }
      .ee-chip[data-active="true"] .ee-chip-dot { background: currentColor; opacity: .75; }
      .ee-chip-count { opacity: .62; font-variant-numeric: tabular-nums; font-size: .92em; }
      .ee-filter-note { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: -2px 0 14px; font-size: .76em; color: var(--ee-ink-3); }
      .ee-inline-clear { display: inline-flex; align-items: center; gap: 3px; padding: 0; border: 0; background: none; color: var(--ee-accent-strong); font-size: 1em; font-weight: 600; }
      .ee-inline-clear:hover { text-decoration: underline; }
      .ee-topic-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(232px, 1fr)); gap: 12px; }
      .ee-library-group { display: flex; flex-direction: column; min-width: 0; }
      .ee-library-group + .ee-library-group { margin-top: 28px; }
      .ee-topic-card { position: relative; display: flex; flex-direction: column; gap: 9px; min-height: 126px; padding: 15px 16px 13px; border: 1px solid var(--ee-line); border-radius: 13px; background: var(--ee-surface); color: var(--ee-ink); text-align: left; box-shadow: var(--ee-shadow-sm); transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
      .ee-topic-card:hover { transform: translateY(-1px); border-color: var(--ee-line-strong); box-shadow: var(--ee-shadow); }
      .ee-topic-cat { display: inline-flex; align-items: center; gap: 6px; color: var(--ee-cat); font-size: .7em; font-weight: 600; line-height: 1.3; }
      .ee-topic-cat-dot { width: 6px; height: 6px; border-radius: 50%; background: var(--ee-cat); flex: none; }
      .ee-topic-title { margin: 0; font-size: .93em; line-height: 1.5; font-weight: 600; color: var(--ee-ink); }
      .ee-topic-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 2px; color: var(--ee-ink-3); font-size: .72em; }
      .ee-status-planned { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border: 1px solid var(--ee-line); border-radius: 999px; background: var(--ee-surface-2); color: var(--ee-ink-3); font-size: .94em; line-height: 1.45; white-space: nowrap; }
      .ee-topic-arrow { color: var(--ee-ink-3); transition: transform .16s ease, color .16s ease; }
      .ee-topic-card:hover .ee-topic-arrow { transform: translateX(2px); color: var(--ee-cat); }
      .ee-empty { padding: 46px 20px; border: 1px dashed var(--ee-line-strong); border-radius: 14px; background: var(--ee-surface-2); text-align: center; color: var(--ee-ink-2); }
      .ee-empty-icon { width: 44px; height: 44px; margin: 0 auto 12px; display: flex; align-items: center; justify-content: center; border-radius: 12px; background: var(--ee-surface-3); color: var(--ee-ink-3); }
      .ee-empty-title { margin: 0 0 5px; font-size: .96em; font-weight: 650; color: var(--ee-ink); }
      .ee-empty-desc { margin: 0 0 14px; font-size: .82em; line-height: 1.6; color: var(--ee-ink-2); }

      .ee-detail-top { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 15px; }
      .ee-back-link { display: inline-flex; align-items: center; gap: 6px; padding: 0; border: 0; background: none; color: var(--ee-ink-2); font-size: .83em; font-weight: 550; }
      .ee-back-link:hover { color: var(--ee-accent-strong); }
      .ee-detail-grid { display: grid; grid-template-columns: minmax(0, 1fr) 280px; gap: 16px; align-items: start; }
      .ee-paper { padding: 27px 30px 20px; border: 1px solid var(--ee-line); border-radius: 16px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); min-width: 0; }
      .ee-paper-head { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .ee-paper-badge { display: inline-flex; align-items: center; padding: 3px 8px; border: 1px solid var(--ee-line); border-radius: 999px; background: var(--ee-surface-2); color: var(--ee-ink-3); font-size: .68em; font-weight: 600; }
      .ee-paper-title { margin: 11px 0 8px; font-size: 1.9em; line-height: 1.27; letter-spacing: -.02em; font-weight: 680; color: var(--ee-ink); text-wrap: balance; }
      .ee-paper-lead { margin: 0; font-size: .91em; line-height: 1.72; color: var(--ee-ink-2); }
      .ee-paper-notice { margin-top: 16px; margin-bottom: 8px; }
      .ee-placeholder-section { padding: 19px 0 3px; border-top: 1px solid var(--ee-line); margin-top: 18px; }
      .ee-placeholder-head { display: flex; align-items: center; gap: 8px; margin-bottom: 8px; }
      .ee-placeholder-title { margin: 0; font-size: .98em; font-weight: 650; color: var(--ee-ink); }
      .ee-placeholder-tag { display: inline-flex; align-items: center; padding: 2px 6px; border: 1px solid var(--ee-line); border-radius: 5px; background: var(--ee-surface-2); color: var(--ee-ink-3); font-size: .64em; font-weight: 600; }
      .ee-placeholder-body { margin: 0 0 12px; font-size: .83em; line-height: 1.68; color: var(--ee-ink-2); }
      .ee-skeleton-lines { display: flex; flex-direction: column; gap: 7px; margin-bottom: 4px; }
      .ee-skeleton-line { height: 7px; border-radius: 99px; background: var(--ee-surface-3); opacity: .8; }
      .ee-skeleton-line.short { width: 64%; }
      .ee-skeleton-line.mid { width: 82%; }
      .ee-aside { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
      .ee-aside-card { padding: 17px; border: 1px solid var(--ee-line); border-radius: 14px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); }
      .ee-aside-title { margin: 0 0 10px; font-size: .86em; font-weight: 650; color: var(--ee-ink); line-height: 1.4; }
      .ee-aside-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
      .ee-aside-list li { display: flex; align-items: flex-start; gap: 8px; font-size: .78em; line-height: 1.55; color: var(--ee-ink-2); }
      .ee-aside-icon { flex: none; margin-top: 1px; color: var(--ee-accent-strong); }
      .ee-source-hint { margin: 0; font-size: .8em; line-height: 1.7; color: var(--ee-ink-2); }

      .ee-card { border: 1px solid var(--ee-line); border-radius: 14px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); }
      .ee-chain { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 8px; margin-bottom: 10px; }
      .ee-stage { position: relative; min-height: 126px; padding: 14px 13px 13px; border: 1px solid var(--ee-line); border-radius: 12px; background: var(--ee-surface); overflow: hidden; }
      .ee-stage::before { content: ''; position: absolute; left: 0; top: 0; width: 100%; height: 2px; background: var(--ee-accent); opacity: .55; }
      .ee-stage-num { margin-bottom: 8px; font-size: .63em; font-weight: 650; letter-spacing: .1em; color: var(--ee-accent-strong); font-variant-numeric: tabular-nums; }
      .ee-stage-title { margin: 0 0 5px; font-size: .88em; font-weight: 650; line-height: 1.4; color: var(--ee-ink); }
      .ee-stage-desc { margin: 0; font-size: .72em; line-height: 1.58; color: var(--ee-ink-2); }
      .ee-two-col { display: grid; grid-template-columns: minmax(0, 1.06fr) minmax(0, .94fr); gap: 14px; align-items: start; margin-top: 18px; }
      .ee-company-card { padding: 20px; }
      .ee-company-top { display: flex; align-items: center; gap: 11px; padding-bottom: 15px; border-bottom: 1px solid var(--ee-line); margin-bottom: 4px; }
      .ee-company-avatar { width: 40px; height: 40px; display: flex; align-items: center; justify-content: center; border-radius: 10px; border: 1px dashed var(--ee-line-strong); color: var(--ee-ink-3); background: var(--ee-surface-2); flex: none; }
      .ee-company-name { margin: 0; font-size: .96em; font-weight: 650; color: var(--ee-ink); }
      .ee-company-meta { margin: 3px 0 0; font-size: .72em; color: var(--ee-ink-3); }
      .ee-field-row { display: grid; grid-template-columns: 150px minmax(0, 1fr); gap: 12px; align-items: baseline; padding: 10px 0; border-bottom: 1px solid var(--ee-line); }
      .ee-field-row:last-child { border-bottom: 0; padding-bottom: 0; }
      .ee-field-label { font-size: .76em; font-weight: 550; color: var(--ee-ink-2); }
      .ee-field-value { min-height: 12px; display: flex; align-items: center; gap: 8px; color: var(--ee-ink-3); font-size: .75em; }
      .ee-field-bar { height: 7px; border-radius: 99px; background: var(--ee-surface-3); flex: 1; }
      .ee-rule-card { padding: 20px; }
      .ee-rule-list { display: flex; flex-direction: column; gap: 11px; margin-top: 12px; }
      .ee-rule-row { display: flex; align-items: flex-start; gap: 10px; font-size: .8em; line-height: 1.62; color: var(--ee-ink-2); }
      .ee-rule-num { flex: none; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; border-radius: 6px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .8em; font-weight: 650; font-variant-numeric: tabular-nums; }
      .ee-inline-action { margin-top: 14px; }
      .ee-radar-list { display: flex; flex-direction: column; gap: 10px; }
      .ee-radar-item { display: grid; grid-template-columns: 42px minmax(0, 1fr) auto; gap: 14px; align-items: start; padding: 16px 18px; border: 1px solid var(--ee-line); border-radius: 13px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); }
      .ee-radar-index { padding-top: 2px; font-size: .95em; font-weight: 650; letter-spacing: .02em; color: var(--ee-cat); font-variant-numeric: tabular-nums; }
      .ee-radar-body { min-width: 0; }
      .ee-radar-title { margin: 0 0 5px; font-size: .99em; font-weight: 650; line-height: 1.45; color: var(--ee-ink); }
      .ee-radar-q { margin: 0; font-size: .82em; line-height: 1.62; color: var(--ee-ink-2); }
      .ee-radar-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 10px; }
      .ee-tag { display: inline-flex; align-items: center; padding: 2px 8px; border: 1px solid var(--ee-line); border-radius: 6px; background: var(--ee-surface-2); color: var(--ee-ink-3); font-size: .68em; line-height: 1.5; }
      .ee-radar-status { display: inline-flex; align-items: center; gap: 5px; padding: 3px 9px; border: 1px solid var(--ee-amber-line); border-radius: 999px; background: var(--ee-amber-soft); color: var(--ee-amber); font-size: .69em; font-weight: 650; white-space: nowrap; }
      .ee-gate-card { margin-top: 16px; padding: 18px 20px; }
      .ee-gate-list { list-style: none; margin: 10px 0 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
      .ee-gate-list li { display: flex; align-items: flex-start; gap: 8px; font-size: .8em; line-height: 1.6; color: var(--ee-ink-2); }
      .ee-gate-list .ee-aside-icon { margin-top: 2px; color: var(--ee-accent-strong); }
      .ee-paths-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
      .ee-path-card { display: flex; flex-direction: column; padding: 20px 20px 16px; border: 1px solid var(--ee-line); border-radius: 15px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); min-width: 0; }
      .ee-path-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 10px; }
      .ee-path-kicker { font-size: .65em; font-weight: 650; letter-spacing: .11em; color: var(--ee-cat); }
      .ee-path-title { margin: 0 0 6px; font-size: 1.16em; font-weight: 660; line-height: 1.4; letter-spacing: -.01em; color: var(--ee-ink); }
      .ee-path-desc { margin: 0 0 10px; font-size: .82em; line-height: 1.63; color: var(--ee-ink-2); }
      .ee-path-audience { margin: 0 0 16px; font-size: .73em; color: var(--ee-ink-3); }
      .ee-steps { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; }
      .ee-step { display: flex; align-items: flex-start; gap: 11px; position: relative; padding-bottom: 13px; }
      .ee-step:last-child { padding-bottom: 0; }
      .ee-step:not(:last-child)::before { content: ''; position: absolute; left: 11px; top: 23px; bottom: 0; width: 1px; background: var(--ee-line-strong); }
      .ee-step-num { position: relative; z-index: 1; flex: none; width: 23px; height: 23px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: var(--ee-cat-soft); color: var(--ee-cat); font-size: .68em; font-weight: 650; font-variant-numeric: tabular-nums; }
      .ee-step-text { padding-top: 2px; font-size: .82em; line-height: 1.55; color: var(--ee-ink-2); }
      .ee-path-foot { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-top: 17px; padding-top: 13px; border-top: 1px solid var(--ee-line); }

      .ee-level-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; }
      .ee-level { position: relative; padding: 15px; border: 1px solid var(--ee-line); border-radius: 13px; background: var(--ee-surface); }
      .ee-level::before { content: ''; position: absolute; left: 15px; right: 15px; top: 0; height: 2px; border-radius: 0 0 2px 2px; background: var(--lv); opacity: .75; }
      .ee-level-draft { --lv: #64748b; --lv-soft: rgba(100, 116, 139, .12); }
      .ee-level-single { --lv: #b45309; --lv-soft: rgba(180, 83, 9, .12); }
      .ee-level-verified { --lv: #0f766e; --lv-soft: rgba(15, 118, 110, .12); }
      .ee-level-stale { --lv: #be123c; --lv-soft: rgba(190, 18, 60, .11); }
      body[data-ds-dark-theme] .ee-level-draft { --lv: #94a3b8; --lv-soft: rgba(148, 163, 184, .14); }
      body[data-ds-dark-theme] .ee-level-single { --lv: #fbbf24; --lv-soft: rgba(251, 191, 36, .13); }
      body[data-ds-dark-theme] .ee-level-verified { --lv: #5eead4; --lv-soft: rgba(94, 234, 212, .13); }
      body[data-ds-dark-theme] .ee-level-stale { --lv: #fb7185; --lv-soft: rgba(251, 113, 133, .13); }
      .ee-level-dot { width: 9px; height: 9px; border-radius: 50%; background: var(--lv); box-shadow: 0 0 0 4px var(--lv-soft); margin: 4px 0 14px 4px; }
      .ee-level-title { margin: 0 0 5px; font-size: .86em; font-weight: 650; color: var(--ee-ink); line-height: 1.4; }
      .ee-level-desc { margin: 0; font-size: .75em; line-height: 1.6; color: var(--ee-ink-2); }
      .ee-tiers { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
      .ee-tier { display: flex; align-items: flex-start; gap: 12px; padding: 16px; border: 1px solid var(--ee-line); border-radius: 13px; background: var(--ee-surface); }
      .ee-tier-letter { flex: none; width: 34px; height: 34px; display: inline-flex; align-items: center; justify-content: center; border-radius: 9px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: 1.02em; font-weight: 680; }
      .ee-tier-title { margin: 0 0 4px; font-size: .86em; font-weight: 650; line-height: 1.4; color: var(--ee-ink); }
      .ee-tier-desc { margin: 0; font-size: .76em; line-height: 1.6; color: var(--ee-ink-2); }
      .ee-flow { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 9px; }
      .ee-flow-step { padding: 14px; border: 1px solid var(--ee-line); border-radius: 12px; background: var(--ee-surface); }
      .ee-flow-num { margin-bottom: 8px; font-size: .63em; font-weight: 650; letter-spacing: .1em; color: var(--ee-accent-strong); }
      .ee-flow-title { margin: 0 0 4px; font-size: .82em; font-weight: 650; line-height: 1.45; color: var(--ee-ink); }
      .ee-flow-desc { margin: 0; font-size: .73em; line-height: 1.58; color: var(--ee-ink-2); }
      .ee-fields-card { margin-top: 16px; padding: 17px 19px; }
      .ee-fields-title { margin: 0 0 5px; font-size: .88em; font-weight: 650; color: var(--ee-ink); }
      .ee-fields-desc { margin: 0; font-size: .8em; line-height: 1.65; color: var(--ee-ink-2); }
      .ee-source-section { margin-top: 24px; }
      .ee-source-section:first-of-type { margin-top: 0; }
      .ee-source-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 11px; }
      .ee-source-head h2 { margin: 0; font-size: 1.04em; font-weight: 650; color: var(--ee-ink); }

      .ee-pref-card { padding: 20px 22px; border: 1px solid var(--ee-line); border-radius: 14px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); margin-bottom: 14px; }
      .ee-pref-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 14px; }
      .ee-pref-title { margin: 0 0 4px; font-size: .98em; font-weight: 650; color: var(--ee-ink); }
      .ee-pref-desc { margin: 0; font-size: .8em; line-height: 1.65; color: var(--ee-ink-2); max-width: 760px; }
      .ee-pref-hint { margin: -6px 0 12px; font-size: .73em; color: var(--ee-ink-3); }
      .ee-interest-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(188px, 1fr)); gap: 8px; }
      .ee-interest { display: flex; align-items: center; gap: 9px; padding: 10px 11px; border: 1px solid var(--ee-line); border-radius: 10px; background: var(--ee-surface-2); color: var(--ee-ink-2); font-size: .82em; text-align: left; transition: background .15s ease, border-color .15s ease, color .15s ease; }
      .ee-interest:hover { background: var(--ee-surface-3); color: var(--ee-ink); }
      .ee-interest[aria-pressed="true"] { border-color: var(--ee-cat); background: var(--ee-cat-soft); color: var(--ee-ink); font-weight: 600; }
      .ee-interest-box { flex: none; width: 17px; height: 17px; display: inline-flex; align-items: center; justify-content: center; border: 1.5px solid var(--ee-line-strong); border-radius: 5px; background: var(--ee-surface); color: transparent; }
      .ee-interest[aria-pressed="true"] .ee-interest-box { border-color: var(--ee-cat); background: var(--ee-cat); color: var(--ee-surface); }
      .ee-segment { display: inline-flex; padding: 3px; gap: 2px; border: 1px solid var(--ee-line); border-radius: 10px; background: var(--ee-surface-2); }
      .ee-segment button { display: inline-flex; align-items: center; gap: 7px; padding: 7px 15px; border: 0; border-radius: 7px; background: transparent; color: var(--ee-ink-2); font-size: .8em; }
      .ee-segment button[aria-pressed="true"] { background: var(--ee-surface); color: var(--ee-ink); font-weight: 650; box-shadow: var(--ee-shadow-sm); }
      .ee-segment-aa { font-weight: 650; line-height: 1; }
      .ee-saved-note { display: inline-flex; align-items: center; gap: 5px; color: var(--ee-accent-strong); font-size: .72em; font-weight: 550; white-space: nowrap; }
      .ee-reset-row { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-top: 14px; }
      .ee-reset-done { display: inline-flex; align-items: center; gap: 4px; color: var(--ee-accent-strong); font-size: .76em; }
      .ee-pref-divider { height: 1px; background: var(--ee-line); margin: 16px 0 0; }

      @media (prefers-reduced-motion: reduce) {
        .ee-app *, .ee-app *::before, .ee-app *::after { transition-duration: .001ms !important; animation-duration: .001ms !important; }
      }
      @container ee-main (max-width: 1000px) {
        .ee-chain { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .ee-flow { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .ee-level-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ee-road { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @container ee-main (max-width: 900px) {
        .ee-hero { grid-template-columns: 1fr; padding: 30px 28px 0; }
        .ee-hero-copy { padding-bottom: 12px; }
        .ee-hero-art { min-height: 186px; padding-bottom: 10px; }
        .ee-art-orbit-b { display: none; }
        .ee-hero-stats { margin: 0 -28px; padding: 17px 28px 19px; }
        .ee-trust { grid-template-columns: 1fr; }
        .ee-two-col { grid-template-columns: 1fr; }
        .ee-detail-grid { grid-template-columns: 1fr; }
        .ee-aside { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; }
        .ee-tiers { grid-template-columns: 1fr; }
      }
      @container ee-main (max-width: 700px) {
        .ee-main-inner { padding: 22px 20px 30px; }
        .ee-hero { padding: 26px 22px 0; border-radius: 16px; }
        .ee-hero-title { font-size: 2.18em; }
        .ee-hero-stats { margin: 0 -22px; padding: 16px 22px 18px; grid-template-columns: repeat(2, minmax(0, 1fr)); row-gap: 14px; }
        .ee-hero-stat:nth-child(3) { padding-left: 0; border-left: 0; }
        .ee-hero-art { min-height: 160px; }
        .ee-art-chip { width: 112px; height: 112px; border-radius: 22px; }
        .ee-art-tag { font-size: .6em; }
        .ee-tag-5 { left: 0; }
        .ee-section-head { align-items: flex-start; flex-direction: column; gap: 8px; }
        .ee-paths-grid { grid-template-columns: 1fr; }
        .ee-flow { grid-template-columns: repeat(2, minmax(0, 1fr)); }
        .ee-aside { grid-template-columns: 1fr; }
        .ee-road { grid-template-columns: 1fr; }
        .ee-field-row { grid-template-columns: 1fr; gap: 4px; }
        .ee-radar-item { grid-template-columns: 30px minmax(0, 1fr); gap: 8px 10px; }
        .ee-radar-status { grid-column: 2; justify-self: start; }
        .ee-pref-head { flex-direction: column; gap: 8px; }
        .ee-pref-card { padding: 16px; }
        .ee-paper { padding: 20px 18px 16px; }
        .ee-paper-title { font-size: 1.55em; }
      }
      @container ee-main (max-width: 520px) {
        .ee-level-grid { grid-template-columns: 1fr; }
        .ee-flow { grid-template-columns: 1fr; }
        .ee-chain { grid-template-columns: 1fr; }
        .ee-hero-stats { grid-template-columns: 1fr; row-gap: 12px; }
        .ee-hero-stat { padding-left: 0; border-left: 0; }
        .ee-hero-art { display: none; }
        .ee-hero-copy { padding-bottom: 22px; }
      }
      @media (max-width: 1100px) {
        .ee-top { padding: 0 16px; gap: 12px; }
        .ee-brand { min-width: 0; }
        .ee-brand-sub { display: none; }
        .ee-local-badge { display: none; }
      }
      @media (max-width: 880px) {
        .ee-side { width: 64px; padding: 16px 9px; align-items: center; gap: 4px; }
        .ee-side-label, .ee-side-card, .ee-nav-label { display: none; }
        .ee-nav { align-items: center; width: 100%; }
        .ee-nav-item { justify-content: center; width: 42px; height: 40px; padding: 0; }
        .ee-settings { margin-top: 4px; }
        .ee-side-spacer { min-height: 8px; }
        .ee-brand-text { display: none; }
        .ee-back-btn span { display: none; }
        .ee-back-btn { width: 34px; padding: 0; justify-content: center; }
      }
    `;

    // ---------------------------------------------------------------------
    // Shared atoms
    // ---------------------------------------------------------------------

    function tr(loc, value) {
      if (typeof value === 'string') return value
      if (value === null || value === undefined) return ''
      return value[loc] ?? value.zh ?? value.en ?? ''
    }

    function makeDict(pairMap) {
      const result = { zh: {}, en: {} }
      for (const [key, value] of Object.entries(pairMap)) {
        result.zh[key] = value.zh
        result.en[key] = value.en
      }
      return result
    }

    const ICON_PATHS = {
      home: ['M3 10.7 12 3l9 7.7', 'M5.5 9.5V21h13V9.5', 'M9.5 21v-6h5v6'],
      compass: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'm15.5 8.5-2 5-5 2 2-5z'],
      library: ['M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15.5H6.5A2.5 2.5 0 0 0 4 21z', 'M4 5.5V21', 'M8 7h8', 'M8 11h6'],
      building: ['M4 21V8l4-2v15', 'M8 21h12V4H8', 'M4 21h16', 'M12 8h4', 'M12 12h4', 'M12 16h4', 'M4 21v-4'],
      chip: ['M8 8h8v8H8z', 'M10 4v4M14 4v4M10 16v4M14 16v4M4 10h4M4 14h4M16 10h4M16 14h4'],
      radio: ['M12 12m-1.4 0a1.4 1.4 0 1 0 2.8 0a1.4 1.4 0 1 0-2.8 0', 'M7.8 7.8a6 6 0 0 0 0 8.4', 'M16.2 7.8a6 6 0 0 1 0 8.4', 'M5 5a10 10 0 0 0 0 14', 'M19 5a10 10 0 0 1 0 14'],
      code: ['M8 8l-4 4 4 4', 'M16 8l4 4-4 4', 'M13.5 5l-3 14'],
      checklist: ['M9 4h6v3H9z', 'M8 5H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2', 'm8.5 13 2.5 2.5 4.5-5'],
      car: ['M5 16V11l2-5h10l2 5v5', 'M3 16h18', 'M6 16v2M18 16v2', 'M7 12h2M15 12h2', 'M7 16h.01M17 16h.01'],
      cap: ['M2.5 9.5 12 5l9.5 4.5L12 14z', 'M6 11.5V17c3 2 9 2 12 0v-5.5', 'M21 10v5'],
      radar: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 8a4 4 0 1 0 0 8a4 4 0 1 0 0-8', 'M12 12l6-6'],
      paths: ['M6 19a2 2 0 1 0 0-4a2 2 0 1 0 0 4', 'M18 9a2 2 0 1 0 0-4a2 2 0 1 0 0 4', 'M8 17h3a4 4 0 0 0 4-4V9a4 4 0 0 1 4-4'],
      shield: ['M12 3 4.5 6v5.5c0 4.3 3.1 7.8 7.5 9.5 4.4-1.7 7.5-5.2 7.5-9.5V6z', 'm8.5 12 2.3 2.3 4.7-4.8'],
      settings: ['M4 7h10M18 7h2M4 17h2M10 17h10', 'M14 5v4M10 15v4'],
      search: ['M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14', 'm16 16 5 5'],
      close: ['M6 6l12 12M18 6 6 18'],
      arrow: ['M5 12h14', 'm13 6 6 6-6 6'],
      left: ['M19 12H5', 'm11 6-6 6 6 6'],
      info: ['M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18', 'M12 11v6', 'M12 7.5h.01'],
      check: ['m5 12.5 4.2 4.2L19 7'],
      reset: ['M20 12a8 8 0 1 1-2.3-5.6', 'M20 4v5h-5'],
    }

    function Icon({ name, size = 18, strokeWidth = 1.65 }) {
      const paths = ICON_PATHS[name] ?? []
      return h('svg', {
        viewBox: '0 0 24 24', width: size, height: size, fill: 'none', stroke: 'currentColor',
        strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': 'true', focusable: 'false',
      }, paths.map((d, index) => h('path', { key: index, d })))
    }

    function BrandMark({ size = 32 }) {
      return h('svg', {
        viewBox: '0 0 64 64', width: size, height: size, 'aria-hidden': 'true', focusable: 'false',
      },
        h('rect', { width: 64, height: 64, rx: 15, fill: '#0b4f4a' }),
        h('rect', { x: 1, y: 1, width: 62, height: 62, rx: 14, fill: 'none', stroke: '#5eead4', strokeOpacity: .28, strokeWidth: 1.5 }),
        h('path', {
          d: 'M12 25h6M12 32h6M12 39h6M46 25h6M46 32h6M46 39h6M25 12v6M32 12v6M39 12v6M25 46v6M32 46v6M39 46v6',
          fill: 'none', stroke: '#99f6e4', strokeWidth: 2.4, strokeLinecap: 'round',
        }),
        h('rect', { x: 18, y: 18, width: 28, height: 28, rx: 7, fill: '#0e7490', fillOpacity: .45, stroke: '#ecfdf8', strokeWidth: 2 }),
        h('path', {
          d: 'M28 24h11M28 32h9M28 40h11M28 24v16',
          fill: 'none', stroke: '#ecfdf8', strokeWidth: 2.8, strokeLinecap: 'round', strokeLinejoin: 'round',
        }),
        h('circle', { cx: 42, cy: 32, r: 2, fill: '#5eead4' }),
      )
    }

    function HeroArt() {
      const pins = [0, 1, 2, 3, 4, 5]
      const tags = ['MCU', 'RTOS', 'AUTOSAR', 'RISC-V', 'SoC', 'Linux']
      return h('div', { className: 'ee-hero-art', 'aria-hidden': 'true' },
        h('div', { className: 'ee-art-orbit ee-art-orbit-a' }),
        h('div', { className: 'ee-art-orbit ee-art-orbit-b' }),
        h('div', { className: 'ee-art-chip' },
          h('div', { className: 'ee-pin-row ee-pin-top' }, pins.map(index => h('span', { key: index }))),
          h('div', { className: 'ee-pin-row ee-pin-bottom' }, pins.map(index => h('span', { key: index }))),
          h('div', { className: 'ee-pin-row ee-pin-left' }, pins.map(index => h('span', { key: index }))),
          h('div', { className: 'ee-pin-row ee-pin-right' }, pins.map(index => h('span', { key: index }))),
          h(BrandMark, { size: 72 }),
        ),
        tags.map((tag, index) => h('span', { key: tag, className: `ee-art-tag ee-tag-${index + 1}` }, tag)),
      )
    }

    function useActiveLocale(getLocale, subscribeLocale) {
      const read = () => {
        try {
          const snapshot = getLocale?.()
          return String(snapshot?.active ?? 'zh')
        } catch {
          return 'zh'
        }
      }
      const [active, setActive] = useState(read)
      useEffect(() => {
        let alive = true
        const sync = () => {
          if (alive) setActive(read())
        }
        sync()
        let unsubscribe
        try {
          unsubscribe = subscribeLocale?.(sync)
        } catch {
          unsubscribe = undefined
        }
        return () => {
          alive = false
          if (typeof unsubscribe === 'function') unsubscribe()
        }
      }, [getLocale, subscribeLocale])
      return active.toLowerCase().startsWith('zh') ? 'zh' : 'en'
    }

    const NAV_ITEMS = [
      { id: 'home', icon: 'home', label: 'nav.home' },
      { id: 'library', icon: 'library', label: 'nav.library' },
      { id: 'industry', icon: 'building', label: 'nav.industry' },
      { id: 'radar', icon: 'radar', label: 'nav.radar' },
      { id: 'paths', icon: 'paths', label: 'nav.paths' },
      { id: 'sources', icon: 'shield', label: 'nav.sources' },
    ]

    function TopBar({
      t, query, setQuery, searchRef, searchWrapRef, searchFocused, setSearchFocused,
      results, onRunSearch, onSubmitSearch, goConversation,
    }) {
      const typeLabel = {
        topic: t('search.type.topic'),
        category: t('search.type.category'),
        path: t('search.type.path'),
        radar: t('search.type.radar'),
      }
      const onKeyDown = (event) => {
        if (event.key === 'Escape') {
          event.preventDefault()
          if (query !== '') setQuery('')
          else {
            setSearchFocused(false)
            searchRef.current?.blur()
          }
        } else if (event.key === 'Enter') {
          event.preventDefault()
          onSubmitSearch()
        }
      }
      return h('header', { className: 'ee-top' },
        h('div', { className: 'ee-brand' },
          h(BrandMark, { size: 34 }),
          h('div', { className: 'ee-brand-text' },
            h('span', { className: 'ee-brand-title' }, t('panel.title')),
            h('span', { className: 'ee-brand-sub' }, 'EMBEDDED ENCYCLOPEDIA'),
          ),
        ),
        h('div', { className: 'ee-search-wrap', ref: searchWrapRef },
          h('div', { className: 'ee-search' },
            h(Icon, { name: 'search', size: 16 }),
            h('input', {
              ref: searchRef,
              className: 'ee-search-input',
              type: 'text',
              role: 'searchbox',
              value: query,
              placeholder: t('search.placeholder'),
              'aria-label': t('search.placeholder'),
              autoComplete: 'off',
              spellCheck: false,
              onChange: event => setQuery(event.target.value),
              onFocus: () => setSearchFocused(true),
              onKeyDown,
            }),
            query !== ''
              ? h('button', {
                type: 'button', className: 'ee-search-clear', 'aria-label': t('search.clear'), title: t('search.clear'),
                onClick: () => {
                  setQuery('')
                  searchRef.current?.focus()
                },
              }, h(Icon, { name: 'close', size: 14 }))
              : null,
          ),
          searchFocused && query.trim() !== ''
            ? h('div', { className: 'ee-search-pop', role: 'listbox', 'aria-label': t('panel.title') },
              results.length > 0
                ? results.map(item => h('button', {
                  key: item.key, type: 'button', role: 'option', className: 'ee-search-item',
                  onMouseDown: event => event.preventDefault(),
                  onClick: () => onRunSearch(item),
                },
                  h('span', { className: `ee-search-item-glyph ee-tone-${item.tone ?? 'teal'}` }, h(Icon, { name: item.icon, size: 16 })),
                  h('span', { className: 'ee-search-item-body' },
                    h('span', { className: 'ee-search-item-title' }, item.title),
                    h('span', { className: 'ee-search-item-sub' }, item.subtitle)),
                  h('span', { className: 'ee-search-item-type' }, typeLabel[item.type] ?? item.type),
                ))
                : h('div', { className: 'ee-search-empty' },
                  h('strong', null, t('search.emptyTitle')),
                  h('span', null, t('search.emptyHint'))),
            )
            : null,
        ),
        h('div', { className: 'ee-top-actions' },
          h('span', { className: 'ee-local-badge' }, h(Icon, { name: 'shield', size: 13 }), t('top.local')),
          h('button', {
            type: 'button', className: 'ee-back-btn', onClick: goConversation, title: t('top.backTitle'),
          }, h(Icon, { name: 'left', size: 15 }), h('span', null, t('top.back'))),
        ),
      )
    }

    function SideNav({ t, view, onSelect, onPrefs }) {
      return h('aside', { className: 'ee-side' },
        h('div', { className: 'ee-side-label' }, t('nav.explore')),
        h('nav', { className: 'ee-nav', 'aria-label': t('nav.explore') },
          NAV_ITEMS.map(item => h('button', {
            key: item.id,
            type: 'button',
            className: 'ee-nav-item' + (view === item.id ? ' ee-active' : ''),
            'aria-current': view === item.id ? 'page' : undefined,
            title: t(item.label),
            onClick: () => onSelect(item.id),
          },
            h(Icon, { name: item.icon, size: 18 }),
            h('span', { className: 'ee-nav-label' }, t(item.label)),
          )),
        ),
        h('div', { className: 'ee-side-spacer' }),
        h('div', { className: 'ee-side-card' },
          h('div', { className: 'ee-side-card-kicker' }, t('side.kicker')),
          h('div', { className: 'ee-side-card-title' }, t('side.title')),
          h('p', { className: 'ee-side-card-text' }, t('side.text')),
          h('button', { type: 'button', className: 'ee-side-link', onClick: () => onSelect('sources') },
            t('side.link'), h(Icon, { name: 'arrow', size: 12 })),
        ),
        h('button', {
          type: 'button',
          className: 'ee-nav-item ee-settings' + (view === 'prefs' ? ' ee-active' : ''),
          'aria-current': view === 'prefs' ? 'page' : undefined,
          title: t('nav.prefs'),
          onClick: onPrefs,
        },
          h(Icon, { name: 'settings', size: 18 }),
          h('span', { className: 'ee-nav-label' }, t('nav.prefs')),
        ),
      )
    }

    function HomeView({ t, loc, prefs, onOpenCategory, onView }) {
      const trustItems = [
        { title: 'home.trust1Title', desc: 'home.trust1Desc' },
        { title: 'home.trust2Title', desc: 'home.trust2Desc' },
        { title: 'home.trust3Title', desc: 'home.trust3Desc' },
      ]
      const roadmap = [
        { tag: 'home.road1Tag', title: 'home.road1Title', desc: 'home.road1Desc', current: true },
        { tag: 'home.road2Tag', title: 'home.road2Title', desc: 'home.road2Desc', current: false },
        { tag: 'home.road3Tag', title: 'home.road3Title', desc: 'home.road3Desc', current: false },
        { tag: 'home.road4Tag', title: 'home.road4Title', desc: 'home.road4Desc', current: false },
      ]
      return h('div', { className: 'ee-view' },
        h('section', { className: 'ee-hero' },
          h('div', { className: 'ee-hero-copy' },
            h('p', { className: 'ee-eyebrow' }, h('span', { className: 'ee-pulse' }), t('home.eyebrow')),
            h('h1', { className: 'ee-hero-title' }, t('home.title')),
            h('p', { className: 'ee-hero-lead' }, t('home.lead')),
            h('div', { className: 'ee-hero-actions' },
              h('button', { type: 'button', className: 'ee-btn ee-btn-primary', onClick: () => onView('library') },
                t('home.cta'), h(Icon, { name: 'arrow', size: 16 })),
              h('button', { type: 'button', className: 'ee-btn ee-btn-ghost', onClick: () => onView('sources') },
                h(Icon, { name: 'shield', size: 15 }), t('home.ctaAlt')),
            ),
          ),
          h(HeroArt),
          h('div', { className: 'ee-hero-stats' },
            [
              { value: String(CATEGORIES.length), label: 'home.statCats' },
              { value: String(TOTAL_TOPICS), label: 'home.statTopics' },
              { value: String(PATHS.length), label: 'home.statPaths' },
              { value: '0', label: 'home.statPublished' },
            ].map(stat => h('div', { key: stat.label, className: 'ee-hero-stat' },
              h('span', { className: 'ee-stat-num' }, stat.value),
              h('span', { className: 'ee-stat-label' }, t(stat.label)),
            )),
          ),
        ),
        h('section', { className: 'ee-section' },
          h('div', { className: 'ee-section-head' },
            h('div', null,
              h('p', { className: 'ee-kicker' }, 'KNOWLEDGE MAP'),
              h('h2', { className: 'ee-h2' }, t('home.sectionStart')),
              h('p', { className: 'ee-sub' }, t('home.sectionStartDesc')),
            ),
            h('button', { type: 'button', className: 'ee-text-link', onClick: () => onView('library') },
              t('home.viewAll'), h(Icon, { name: 'arrow', size: 13 })),
          ),
          h('div', { className: 'ee-grid-cats' },
            CATEGORIES.map((category, index) => {
              const following = prefs.interests.includes(category.id)
              return h('button', {
                key: category.id,
                type: 'button',
                className: `ee-cat-card ee-tone-${category.tone}`,
                onClick: () => onOpenCategory(category.id),
              },
                h('span', { className: 'ee-cat-top' },
                  h('span', { className: 'ee-cat-icon' }, h(Icon, { name: category.icon, size: 18 })),
                  h('span', { className: 'ee-cat-index' }, String(index + 1).padStart(2, '0')),
                ),
                h('span', { className: 'ee-cat-title' }, tr(loc, category.title)),
                h('span', { className: 'ee-cat-desc' }, tr(loc, category.summary)),
                h('span', { className: 'ee-cat-foot' },
                  h('span', null, following
                    ? h('span', { className: 'ee-follow-dot' }, h(Icon, { name: 'check', size: 12 }), t('prefs.following'))
                    : t('library.topicCount', { count: category.topics.length })),
                  h('span', { className: 'ee-cat-arrow' }, h(Icon, { name: 'arrow', size: 15 })),
                ),
              )
            }),
          ),
        ),
        h('section', { className: 'ee-section' },
          h('div', { className: 'ee-section-head' },
            h('div', null,
              h('p', { className: 'ee-kicker' }, 'HOW WE VERIFY'),
              h('h2', { className: 'ee-h2' }, t('home.sectionTrust')),
              h('p', { className: 'ee-sub' }, t('home.sectionTrustDesc')),
            ),
            h('button', { type: 'button', className: 'ee-text-link', onClick: () => onView('sources') },
              t('home.trustLink'), h(Icon, { name: 'arrow', size: 13 })),
          ),
          h('div', { className: 'ee-trust' },
            trustItems.map((item, index) => h('div', { key: item.title, className: 'ee-trust-item' },
              h('span', { className: 'ee-trust-num' }, String(index + 1).padStart(2, '0')),
              h('div', null,
                h('h3', { className: 'ee-trust-title' }, t(item.title)),
                h('p', { className: 'ee-trust-desc' }, t(item.desc)),
              ),
            )),
          ),
        ),
        h('section', { className: 'ee-section' },
          h('div', { className: 'ee-section-head' },
            h('div', null,
              h('p', { className: 'ee-kicker' }, 'ROADMAP'),
              h('h2', { className: 'ee-h2' }, t('home.sectionRoad')),
              h('p', { className: 'ee-sub' }, t('home.sectionRoadDesc')),
            ),
          ),
          h('div', { className: 'ee-road' },
            roadmap.map(item => h('div', { key: item.title, className: 'ee-road-item', 'data-current': item.current ? 'true' : 'false' },
              h('span', { className: 'ee-road-tag' }, t(item.tag)),
              h('h3', { className: 'ee-road-title' }, t(item.title)),
              h('p', { className: 'ee-road-desc' }, t(item.desc)),
            )),
          ),
        ),
        h('p', { className: 'ee-disclaimer' }, t('home.disclaimer')),
      )
    }

    function LibraryView({ t, loc, prefs, category, onCategory, query, onClearQuery, onOpenTopic }) {
      const normalized = query.trim().toLowerCase()
      const tokens = normalized.split(/\s+/).filter(Boolean)
      const matched = CATEGORIES.map(item => {
        const topics = item.topics.filter(topic => {
          if (tokens.length === 0) return true
          const haystack = `${tr(loc, topic.title)} ${tr(loc, item.title)}`.toLowerCase()
          return tokens.every(token => haystack.includes(token))
        })
        return { category: item, topics }
      })
      const totalMatched = matched.reduce((count, group) => count + group.topics.length, 0)
      const visibleGroups = matched.filter(group => (category === 'all' || group.category.id === category) && group.topics.length > 0)
      const countFor = id => id === 'all'
        ? totalMatched
        : (matched.find(group => group.category.id === id)?.topics.length ?? 0)
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('library.eyebrow')),
          h('h1', null, t('library.title')),
          h('p', null, t('library.desc')),
        ),
        h('div', { className: 'ee-chips', role: 'group', 'aria-label': t('library.title') },
          h('button', {
            type: 'button', className: 'ee-chip', 'data-active': category === 'all' ? 'true' : 'false',
            onClick: () => onCategory('all'),
          }, t('filter.all'), h('span', { className: 'ee-chip-count' }, String(countFor('all')))),
          CATEGORIES.map(item => h('button', {
            key: item.id, type: 'button', className: `ee-chip ee-tone-${item.tone}`,
            'data-active': category === item.id ? 'true' : 'false',
            onClick: () => onCategory(item.id),
          },
            h('span', { className: 'ee-chip-dot' }),
            tr(loc, item.title),
            prefs.interests.includes(item.id) ? h(Icon, { name: 'check', size: 11 }) : null,
            h('span', { className: 'ee-chip-count' }, String(countFor(item.id))),
          )),
        ),
        normalized !== ''
          ? h('div', { className: 'ee-filter-note' },
            h(Icon, { name: 'search', size: 13 }),
            h('span', null, t('library.searching', { query: query.trim() })),
            h('button', { type: 'button', className: 'ee-inline-clear', onClick: onClearQuery },
              t('library.clearSearch')),
          )
          : null,
        visibleGroups.length > 0
          ? visibleGroups.map(group => h('section', { key: group.category.id, className: 'ee-library-group' },
            h('div', { className: 'ee-section-head' },
              h('div', { className: `ee-tone-${group.category.tone}` },
                h('p', { className: 'ee-kicker' }, String(CATEGORIES.findIndex(item => item.id === group.category.id) + 1).padStart(2, '0')),
                h('h2', { className: 'ee-h2' }, tr(loc, group.category.title)),
                h('p', { className: 'ee-sub' }, tr(loc, group.category.summary)),
              ),
            ),
            h('div', { className: 'ee-topic-grid' },
              group.topics.map(topic => h('button', {
                key: topic.id,
                type: 'button',
                className: `ee-topic-card ee-tone-${group.category.tone}`,
                onClick: () => onOpenTopic(group.category.id, topic.id),
              },
                h('span', { className: 'ee-topic-cat' },
                  h('span', { className: 'ee-topic-cat-dot' }),
                  tr(loc, group.category.title),
                ),
                h('span', { className: 'ee-topic-title' }, tr(loc, topic.title)),
                h('span', { className: 'ee-topic-foot' },
                  h('span', { className: 'ee-status-planned' }, t('library.planned')),
                  h('span', { className: 'ee-topic-arrow' }, h(Icon, { name: 'arrow', size: 14 })),
                ),
              )),
            ),
          ))
          : h('div', { className: 'ee-empty' },
            h('div', { className: 'ee-empty-icon' }, h(Icon, { name: 'search', size: 22 })),
            h('h2', { className: 'ee-empty-title' }, t('library.emptyTitle')),
            h('p', { className: 'ee-empty-desc' }, t('library.emptyDesc')),
            h('button', {
              type: 'button', className: 'ee-btn ee-btn-secondary',
              onClick: () => {
                onClearQuery()
                onCategory('all')
              },
            }, t('library.clearSearch')),
          ),
      )
    }

    function TopicPreview({ t, loc, category, topic, onBack }) {
      const sections = [
        { title: 'detail.s1Title', body: 'detail.s1Body' },
        { title: 'detail.s2Title', body: 'detail.s2Body' },
        { title: 'detail.s3Title', body: 'detail.s3Body' },
        { title: 'detail.s4Title', body: 'detail.s4Body' },
        { title: 'detail.s5Title', body: 'detail.s5Body' },
      ]
      return h('div', { className: 'ee-view' },
        h('div', { className: 'ee-detail-top' },
          h('button', { type: 'button', className: 'ee-back-link', onClick: onBack },
            h(Icon, { name: 'left', size: 15 }), t('detail.back')),
        ),
        h('div', { className: 'ee-detail-grid' },
          h('article', { className: `ee-paper ee-tone-${category.tone}` },
            h('div', { className: 'ee-paper-head' },
              h('span', { className: 'ee-topic-cat' },
                h('span', { className: 'ee-topic-cat-dot' }),
                tr(loc, category.title),
              ),
              h('span', { className: 'ee-paper-badge' }, t('detail.badge')),
            ),
            h('h1', { className: 'ee-paper-title' }, tr(loc, topic.title)),
            h('p', { className: 'ee-paper-lead' }, t('detail.lead')),
            h('div', { className: 'ee-notice ee-paper-notice' },
              h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
              h('span', null, t('detail.notice')),
            ),
            sections.map(section => h('section', { key: section.title, className: 'ee-placeholder-section' },
              h('div', { className: 'ee-placeholder-head' },
                h('h2', { className: 'ee-placeholder-title' }, t(section.title)),
                h('span', { className: 'ee-placeholder-tag' }, t('detail.placeholder')),
              ),
              h('p', { className: 'ee-placeholder-body' }, t(section.body)),
              h('div', { className: 'ee-skeleton-lines', 'aria-hidden': 'true' },
                h('span', { className: 'ee-skeleton-line' }),
                h('span', { className: 'ee-skeleton-line mid' }),
                h('span', { className: 'ee-skeleton-line short' }),
              ),
            )),
          ),
          h('aside', { className: 'ee-aside' },
            h('div', { className: 'ee-aside-card' },
              h('h2', { className: 'ee-aside-title' }, t('detail.asideTitle')),
              h('ul', { className: 'ee-aside-list' },
                [1, 2, 3, 4].map(number => h('li', { key: number },
                  h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'check', size: 14 })),
                  t(`detail.aside${number}`),
                )),
              ),
            ),
            h('div', { className: `ee-aside-card ee-tone-${category.tone}` },
              h('h2', { className: 'ee-aside-title' }, t('detail.sourceTitle')),
              h('p', { className: 'ee-source-hint' }, tr(loc, category.sourceHint)),
            ),
          ),
        ),
      )
    }

    function IndustryView({ t, loc, onOpenCategory }) {
      const fields = ['industry.field1', 'industry.field2', 'industry.field3', 'industry.field4', 'industry.field5']
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('industry.eyebrow')),
          h('h1', null, t('industry.title')),
          h('p', null, t('industry.desc')),
        ),
        h('div', { className: 'ee-notice' },
          h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
          h('span', null, t('industry.notice')),
        ),
        h('section', { className: 'ee-view' },
          h('div', { className: 'ee-section-head' },
            h('div', null,
              h('p', { className: 'ee-kicker' }, 'VALUE CHAIN'),
              h('h2', { className: 'ee-h2' }, t('industry.chainTitle')),
            ),
          ),
          h('div', { className: 'ee-chain' },
            STAGES.map(stage => h('article', { key: stage.id, className: 'ee-stage' },
              h('div', { className: 'ee-stage-num' }, stage.num),
              h('h3', { className: 'ee-stage-title' }, tr(loc, stage.title)),
              h('p', { className: 'ee-stage-desc' }, tr(loc, stage.desc)),
            )),
          ),
        ),
        h('div', { className: 'ee-two-col' },
          h('section', { className: 'ee-card ee-company-card' },
            h('div', { className: 'ee-company-top' },
              h('span', { className: 'ee-company-avatar' }, h(Icon, { name: 'building', size: 18 })),
              h('div', null,
                h('p', { className: 'ee-kicker' }, t('industry.templateKicker')),
                h('h2', { className: 'ee-company-name' }, t('industry.templateTitle')),
              ),
            ),
            fields.map(key => h('div', { key, className: 'ee-field-row' },
              h('span', { className: 'ee-field-label' }, t(key)),
              h('span', { className: 'ee-field-value' },
                h('span', { className: 'ee-field-bar', 'aria-hidden': 'true' }),
                t('industry.tbd'),
              ),
            )),
          ),
          h('section', { className: 'ee-card ee-rule-card' },
            h('h2', { className: 'ee-h2' }, t('industry.rulesTitle')),
            h('div', { className: 'ee-rule-list' },
              [1, 2, 3, 4].map(number => h('div', { key: number, className: 'ee-rule-row' },
                h('span', { className: 'ee-rule-num' }, String(number).padStart(2, '0')),
                h('span', null, t(`industry.rule${number}`)),
              )),
            ),
            h('div', { className: 'ee-inline-action' },
              h('button', {
                type: 'button', className: 'ee-btn ee-btn-secondary',
                onClick: () => onOpenCategory('industry'),
              }, t('industry.cta'), h(Icon, { name: 'arrow', size: 15 })),
            ),
          ),
        ),
      )
    }

    function RadarView({ t, loc }) {
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('radar.eyebrow')),
          h('h1', null, t('radar.title')),
          h('p', null, t('radar.desc')),
        ),
        h('div', { className: 'ee-notice' },
          h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
          h('span', null, t('radar.notice')),
        ),
        h('div', { className: 'ee-radar-list' },
          RADAR.map((item, index) => h('article', { key: item.id, className: `ee-radar-item ee-tone-${item.tone}` },
            h('span', { className: 'ee-radar-index' }, String(index + 1).padStart(2, '0')),
            h('div', { className: 'ee-radar-body' },
              h('h2', { className: 'ee-radar-title' }, tr(loc, item.title)),
              h('p', { className: 'ee-radar-q' }, tr(loc, item.question)),
              h('div', { className: 'ee-radar-meta' },
                h('span', { className: 'ee-tag' }, tr(loc, item.tag)),
              ),
            ),
            h('span', { className: 'ee-radar-status' },
              h(Icon, { name: 'radar', size: 12 }),
              t('radar.status'),
            ),
          )),
        ),
        h('div', { className: 'ee-card ee-gate-card' },
          h('h2', { className: 'ee-aside-title' }, t('radar.gateTitle')),
          h('ul', { className: 'ee-gate-list' },
            [1, 2, 3].map(number => h('li', { key: number },
              h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'check', size: 14 })),
              t(`radar.gate${number}`),
            )),
          ),
        ),
      )
    }

    function PathsView({ t, loc, onOpenCategory }) {
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('paths.eyebrow')),
          h('h1', null, t('paths.title')),
          h('p', null, t('paths.desc')),
        ),
        h('div', { className: 'ee-notice' },
          h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
          h('span', null, t('paths.notice')),
        ),
        h('div', { className: 'ee-paths-grid' },
          PATHS.map((path, index) => h('article', { key: path.id, className: `ee-path-card ee-tone-${path.tone}` },
            h('div', { className: 'ee-path-top' },
              h('span', { className: 'ee-path-kicker' }, `PATH ${String(index + 1).padStart(2, '0')}`),
              h('span', { className: 'ee-status-planned' }, t('paths.status')),
            ),
            h('h2', { className: 'ee-path-title' }, tr(loc, path.title)),
            h('p', { className: 'ee-path-desc' }, tr(loc, path.desc)),
            h('p', { className: 'ee-path-audience' }, tr(loc, path.audience)),
            h('ol', { className: 'ee-steps' },
              path.steps.map((step, stepIndex) => h('li', { key: stepIndex, className: 'ee-step' },
                h('span', { className: 'ee-step-num' }, String(stepIndex + 1).padStart(2, '0')),
                h('span', { className: 'ee-step-text' }, tr(loc, step)),
              )),
            ),
            h('div', { className: 'ee-path-foot' },
              h('button', {
                type: 'button', className: 'ee-text-link',
                onClick: () => onOpenCategory(path.category),
              }, t('paths.openSection'), h(Icon, { name: 'arrow', size: 13 })),
            ),
          )),
        ),
      )
    }

    function SourcesView({ t }) {
      const levels = [
        { id: 'draft', title: 'sources.level1Title', desc: 'sources.level1Desc' },
        { id: 'single', title: 'sources.level2Title', desc: 'sources.level2Desc' },
        { id: 'verified', title: 'sources.level3Title', desc: 'sources.level3Desc' },
        { id: 'stale', title: 'sources.level4Title', desc: 'sources.level4Desc' },
      ]
      const tiers = [
        { letter: 'A', title: 'sources.tierA', desc: 'sources.tierADesc' },
        { letter: 'B', title: 'sources.tierB', desc: 'sources.tierBDesc' },
        { letter: 'C', title: 'sources.tierC', desc: 'sources.tierCDesc' },
      ]
      const flow = [1, 2, 3, 4, 5].map(number => ({
        number: String(number).padStart(2, '0'),
        title: `sources.flow${number}`,
        desc: `sources.flow${number}Desc`,
      }))
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('sources.eyebrow')),
          h('h1', null, t('sources.title')),
          h('p', null, t('sources.desc')),
        ),
        h('section', { className: 'ee-source-section' },
          h('div', { className: 'ee-source-head' }, h('h2', null, t('sources.levelsTitle'))),
          h('div', { className: 'ee-level-grid' },
            levels.map(level => h('article', { key: level.id, className: `ee-level ee-level-${level.id}` },
              h('div', { className: 'ee-level-dot', 'aria-hidden': 'true' }),
              h('h3', { className: 'ee-level-title' }, t(level.title)),
              h('p', { className: 'ee-level-desc' }, t(level.desc)),
            )),
          ),
        ),
        h('section', { className: 'ee-source-section' },
          h('div', { className: 'ee-source-head' }, h('h2', null, t('sources.tiersTitle'))),
          h('div', { className: 'ee-tiers' },
            tiers.map(tier => h('article', { key: tier.letter, className: 'ee-tier' },
              h('span', { className: 'ee-tier-letter' }, tier.letter),
              h('div', null,
                h('h3', { className: 'ee-tier-title' }, t(tier.title)),
                h('p', { className: 'ee-tier-desc' }, t(tier.desc)),
              ),
            )),
          ),
        ),
        h('section', { className: 'ee-source-section' },
          h('div', { className: 'ee-source-head' }, h('h2', null, t('sources.flowTitle'))),
          h('div', { className: 'ee-flow' },
            flow.map(step => h('article', { key: step.number, className: 'ee-flow-step' },
              h('div', { className: 'ee-flow-num' }, step.number),
              h('h3', { className: 'ee-flow-title' }, t(step.title)),
              h('p', { className: 'ee-flow-desc' }, t(step.desc)),
            )),
          ),
        ),
        h('div', { className: 'ee-card ee-fields-card' },
          h('h2', { className: 'ee-fields-title' }, t('sources.entryFieldsTitle')),
          h('p', { className: 'ee-fields-desc' }, t('sources.entryFieldsDesc')),
        ),
      )
    }

    function PrefsView({ t, loc, prefs, onToggleInterest, onChangeSize, onReset }) {
      const [resetDone, setResetDone] = useState(false)
      const resetTimer = useRef(null)
      useEffect(() => () => {
        if (resetTimer.current !== null) clearTimeout(resetTimer.current)
      }, [])
      const handleReset = () => {
        onReset()
        setResetDone(true)
        if (resetTimer.current !== null) clearTimeout(resetTimer.current)
        resetTimer.current = setTimeout(() => {
          setResetDone(false)
          resetTimer.current = null
        }, 2400)
      }
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('prefs.eyebrow')),
          h('h1', null, t('prefs.title')),
          h('p', null, t('prefs.desc')),
        ),
        h('section', { className: 'ee-pref-card' },
          h('div', { className: 'ee-pref-head' },
            h('div', null,
              h('h2', { className: 'ee-pref-title' }, t('prefs.interestsTitle')),
              h('p', { className: 'ee-pref-desc' }, t('prefs.interestsDesc')),
            ),
          ),
          h('p', { className: 'ee-pref-hint' }, t('prefs.interestsHint')),
          h('div', { className: 'ee-interest-grid' },
            CATEGORIES.map(category => {
              const selected = prefs.interests.includes(category.id)
              return h('button', {
                key: category.id,
                type: 'button',
                className: `ee-interest ee-tone-${category.tone}`,
                'aria-pressed': selected ? 'true' : 'false',
                onClick: () => onToggleInterest(category.id),
              },
                h('span', { className: 'ee-interest-box' }, h(Icon, { name: 'check', size: 11 })),
                h(Icon, { name: category.icon, size: 16 }),
                h('span', null, tr(loc, category.title)),
              )
            }),
          ),
        ),
        h('section', { className: 'ee-pref-card' },
          h('div', { className: 'ee-pref-head' },
            h('div', null,
              h('h2', { className: 'ee-pref-title' }, t('prefs.readingTitle')),
              h('p', { className: 'ee-pref-desc' }, t('prefs.readingDesc')),
            ),
          ),
          h('div', { className: 'ee-segment', role: 'group', 'aria-label': t('prefs.readingTitle') },
            h('button', {
              type: 'button', 'aria-pressed': prefs.readingSize === 'standard' ? 'true' : 'false',
              onClick: () => onChangeSize('standard'),
            }, h('span', { className: 'ee-segment-aa', style: { fontSize: '.86em' } }, 'Aa'), t('prefs.sizeStandard')),
            h('button', {
              type: 'button', 'aria-pressed': prefs.readingSize === 'comfortable' ? 'true' : 'false',
              onClick: () => onChangeSize('comfortable'),
            }, h('span', { className: 'ee-segment-aa', style: { fontSize: '1.08em' } }, 'Aa'), t('prefs.sizeComfortable')),
          ),
        ),
        h('section', { className: 'ee-pref-card' },
          h('div', { className: 'ee-pref-head' },
            h('div', null,
              h('h2', { className: 'ee-pref-title' }, t('prefs.dataTitle')),
              h('p', { className: 'ee-pref-desc' }, t('prefs.dataDesc')),
            ),
            h('span', { className: 'ee-saved-note' }, h(Icon, { name: 'check', size: 13 }), t('prefs.saved')),
          ),
          h('div', { className: 'ee-reset-row' },
            h('button', { type: 'button', className: 'ee-btn ee-btn-secondary', onClick: handleReset },
              h(Icon, { name: 'reset', size: 15 }), t('prefs.reset')),
            resetDone ? h('span', { className: 'ee-reset-done' }, h(Icon, { name: 'check', size: 13 }), t('prefs.resetDone')) : null,
          ),
        ),
      )
    }

    function Footer({ t }) {
      return h('footer', { className: 'ee-foot' },
        h('span', null, t('foot.left')),
        h('span', null, t('foot.right')),
      )
    }

    function PanelIcon({ size }) {
      return h(Icon, { name: 'chip', size: size ?? 16 })
    }

    function EncyclopediaPage({ t, getLocale, subscribeLocale, goConversation }) {
      const loc = useActiveLocale(getLocale, subscribeLocale)
      const [view, setView] = useState('home')
      const [category, setCategory] = useState('all')
      const [topic, setTopic] = useState(null)
      const [query, setQuery] = useState('')
      const [searchFocused, setSearchFocused] = useState(false)
      const [prefs, setPrefs] = useState(readPrefs)
      const searchRef = useRef(null)
      const searchWrapRef = useRef(null)
      const mainRef = useRef(null)

      useEffect(() => {
        try {
          window.localStorage.setItem(STORE_KEY, JSON.stringify(prefs))
        } catch {
          // Storage can be unavailable or full; the interface still works in memory.
        }
      }, [prefs])

      useEffect(() => {
        if (mainRef.current !== null) mainRef.current.scrollTop = 0
      }, [view, category, topic])

      useEffect(() => {
        if (!searchFocused) return undefined
        const onPointerDown = (event) => {
          const wrap = searchWrapRef.current
          if (wrap !== null && !wrap.contains(event.target)) setSearchFocused(false)
        }
        document.addEventListener('mousedown', onPointerDown)
        return () => document.removeEventListener('mousedown', onPointerDown)
      }, [searchFocused])

      const searchItems = useMemo(() => {
        const items = []
        for (const item of CATEGORIES) {
          items.push({
            key: `category:${item.id}`, type: 'category', icon: item.icon, tone: item.tone,
            title: tr(loc, item.title), subtitle: tr(loc, item.summary), categoryId: item.id,
          })
          for (const entry of item.topics) {
            items.push({
              key: `topic:${item.id}:${entry.id}`, type: 'topic', icon: item.icon, tone: item.tone,
              title: tr(loc, entry.title), subtitle: tr(loc, item.title),
              categoryId: item.id, topicId: entry.id,
            })
          }
        }
        for (const item of PATHS) {
          items.push({
            key: `path:${item.id}`, type: 'path', icon: 'paths', tone: item.tone,
            title: tr(loc, item.title), subtitle: t('nav.paths'),
          })
        }
        for (const item of RADAR) {
          items.push({
            key: `radar:${item.id}`, type: 'radar', icon: 'radar', tone: item.tone,
            title: tr(loc, item.title), subtitle: tr(loc, item.tag),
          })
        }
        return items
      }, [loc, t])

      const results = useMemo(() => {
        const normalized = query.trim().toLowerCase()
        if (normalized === '') return []
        const tokens = normalized.split(/\s+/).filter(Boolean)
        return searchItems.filter(item => {
          const haystack = `${item.title} ${item.subtitle}`.toLowerCase()
          return tokens.every(token => haystack.includes(token))
        }).slice(0, 8)
      }, [query, searchItems])

      const closeSearch = () => {
        setQuery('')
        setSearchFocused(false)
      }

      const openCategory = (categoryId) => {
        const next = CATEGORY_BY_ID.has(categoryId) ? categoryId : 'all'
        setView('library')
        setCategory(next)
        setTopic(null)
        closeSearch()
      }

      const openTopic = (categoryId, topicId) => {
        setView('library')
        setCategory(categoryId)
        setTopic({ categoryId, topicId })
        closeSearch()
      }

      const selectView = (next) => {
        setView(next)
        setTopic(null)
        if (next === 'library') setCategory('all')
        closeSearch()
      }

      const runSearchItem = (item) => {
        if (item.type === 'category') openCategory(item.categoryId)
        else if (item.type === 'topic') openTopic(item.categoryId, item.topicId)
        else if (item.type === 'path') selectView('paths')
        else if (item.type === 'radar') selectView('radar')
      }

      const submitSearch = () => {
        const normalized = query.trim()
        if (normalized === '') return
        setSearchFocused(false)
        setView('library')
        setCategory('all')
        setTopic(null)
      }

      const toggleInterest = (id) => {
        setPrefs(current => ({
          ...current,
          interests: current.interests.includes(id)
            ? current.interests.filter(item => item !== id)
            : [...current.interests, id],
        }))
      }

      const changeSize = (readingSize) => {
        setPrefs(current => ({
          ...current,
          readingSize: readingSize === 'comfortable' ? 'comfortable' : 'standard',
        }))
      }

      const resetPrefs = () => setPrefs(sanitizePrefs(DEFAULT_PREFS))

      let content
      if (view === 'library') {
        const group = topic === null ? undefined : CATEGORY_BY_ID.get(topic.categoryId)
        const entry = group === undefined || topic === null
          ? undefined
          : group.topics.find(item => item.id === topic.topicId)
        if (group !== undefined && entry !== undefined) {
          content = h(TopicPreview, {
            t, loc, category: group, topic: entry,
            onBack: () => setTopic(null),
          })
        } else {
          content = h(LibraryView, {
            t, loc, prefs, category, query,
            onCategory: (id) => {
              setCategory(id)
              setTopic(null)
            },
            onClearQuery: () => setQuery(''),
            onOpenTopic: openTopic,
          })
        }
      } else if (view === 'industry') {
        content = h(IndustryView, { t, loc, onOpenCategory: openCategory })
      } else if (view === 'radar') {
        content = h(RadarView, { t, loc })
      } else if (view === 'paths') {
        content = h(PathsView, { t, loc, onOpenCategory: openCategory })
      } else if (view === 'sources') {
        content = h(SourcesView, { t })
      } else if (view === 'prefs') {
        content = h(PrefsView, {
          t, loc, prefs, onToggleInterest: toggleInterest, onChangeSize: changeSize, onReset: resetPrefs,
        })
      } else {
        content = h(HomeView, { t, loc, prefs, onOpenCategory: openCategory, onView: selectView })
      }

      return h('div', { className: 'ee-app', style: { '--ee-scale': prefs.readingSize === 'comfortable' ? '1.08' : '1' } },
        h(TopBar, {
          t, query, setQuery, searchRef, searchWrapRef, searchFocused, setSearchFocused,
          results, onRunSearch: runSearchItem, onSubmitSearch: submitSearch, goConversation,
        }),
        h('div', { className: 'ee-shell' },
          h(SideNav, { t, view, onSelect: selectView, onPrefs: () => selectView('prefs') }),
          h('main', { className: 'ee-main', ref: mainRef },
            h('div', { className: 'ee-main-inner' },
              content,
              h(Footer, { t }),
            ),
          ),
        ),
      )
    }

    const dictionaries = makeDict(UI_TEXT)

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        const style = document.createElement('style')
        style.dataset.dshPlugin = NS
        style.textContent = CSS
        ctx.effect(() => {
          document.head.append(style)
          return () => { style.remove() }
        }, 'embedded-encyclopedia: styles')

        ctx.effect(() => ctx.locale.register(NS, dictionaries), 'embedded-encyclopedia: dictionaries')

        const getLocale = () => ctx.locale.getLocale()
        const subscribeLocale = listener => ctx.locale.subscribe(listener)
        const layout = ctx.get('layout')
        const goConversation = () => {
          if (layout !== undefined && typeof layout.selectPanel === 'function') {
            try {
              layout.selectPanel('conversation')
            } catch {
              // Navigation can fail if the panel is being disposed; do nothing.
            }
          }
        }
        const boundLabel = ctx.locale.bind(NS)

        ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
          name: 'sidebar.panellist',
          id: PANEL_ID,
          order: 30,
          locale: NS,
          label: () => boundLabel('panel.title'),
        }, PanelIcon))

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main',
          key: PANEL_ID,
          locale: NS,
          inject: () => ({ getLocale, subscribeLocale, goConversation }),
        }, EncyclopediaPage))
      },
    }
  },
})
