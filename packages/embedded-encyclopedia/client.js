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

    // ---------------------------------------------------------------------
    // Published entries — 0.1.0 initial batch
    //
    // Every factual statement is tied to at least one listed source; the
    // verification notes record which sources corroborate each other and
    // what the entry intentionally does not claim. Everything else in the
    // knowledge library remains a planning title until researched.
    // ---------------------------------------------------------------------

    const SOURCES = {
      'arm-embedded': {
        title: {
          zh: 'Embedded systems — Arm Cortex-A Series Programmer’s Guide for ARMv7-A',
          en: 'Embedded systems — Arm Cortex-A Series Programmer’s Guide for ARMv7-A',
        },
        publisher: { zh: 'Arm 开发者文档', en: 'Arm Developer Documentation' },
        url: 'https://developer.arm.com/documentation/den0013/0400/Introduction/Embedded-systems',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Arm 官方开发者文档：给出嵌入式系统的传统定义、典型例子，以及与通用计算机的对比。',
          en: 'Arm developer documentation: the conventional definition, examples, and the contrast with general-purpose computers.',
        },
      },
      'sei-1987': {
        title: {
          zh: 'Ada for Embedded Systems: Issues and Questions（CMU/SEI-87-TR-026）',
          en: 'Ada for Embedded Systems: Issues and Questions (CMU/SEI-87-TR-026)',
        },
        publisher: { zh: 'Carnegie Mellon University, Software Engineering Institute', en: 'Carnegie Mellon University, Software Engineering Institute' },
        url: 'https://insights.sei.cmu.edu/documents/917/1987_005_001_15554.pdf',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'CMU/SEI 技术报告（1987 年 12 月）：从与更大系统的关系出发，定义嵌入式计算机系统及其实时计算、通信与控制角色。',
          en: 'CMU/SEI technical report (December 1987): defines an embedded computer system through its role inside a larger system and its real-time computation, communication, and control functions.',
        },
      },
      'kepu-embedded': {
        title: { zh: '嵌入式系统', en: 'Embedded systems' },
        publisher: { zh: '科普中国', en: 'China Science Communication' },
        url: 'https://cloud.kepuchina.cn/newSearch/imgText?id=6974129473515286528',
        kind: 'B', accessed: '2026-12-17',
        note: {
          zh: '中文科普资料：补充了嵌入式系统按应用需求裁剪软硬件，以及功能、可靠性、成本、体积、功耗、环境等约束的表述。仅作辅助来源。',
          en: 'Chinese science-popularization article: adds the design-constraint framing around function, reliability, cost, size, power, and environment. Used only as a supporting source.',
        },
      },
      'st-mcu-mpu': {
        title: { zh: 'Microcontrollers (MCU) and Microprocessors (MPU)', en: 'Microcontrollers (MCU) and Microprocessors (MPU)' },
        publisher: { zh: 'STMicroelectronics', en: 'STMicroelectronics' },
        url: 'https://www.st.com/en/microcontrollers-microprocessors.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'ST 官方产品页：说明 MCU 把处理器、存储器和 I/O 外设集成在一颗芯片上；MPU 通常需要外部存储器和外设，常用于运行 Linux 等操作系统的设备。',
          en: 'ST official page: an MCU combines a processor, memory, and I/O peripherals on one chip; an MPU typically needs external memory and peripherals and is often used in devices running operating systems such as Linux.',
        },
      },
      'microchip-mcu-mpu': {
        title: { zh: 'Differences Between MCU and MPU Development', en: 'Differences Between MCU and MPU Development' },
        publisher: { zh: 'Microchip Technology — Developer Help', en: 'Microchip Technology — Developer Help' },
        url: 'https://developerhelp.microchip.com/xwiki/bin/view/products/mcu-mpu/32bit-mpu/differences-between-mcu-and-mpu-development',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Microchip 官方开发者文档：MCU 倾向于单封装集成 CPU、非易失性程序存储、SRAM 与外设；也指出工艺进步使 MCU 的处理能力更接近 MPU。',
          en: 'Microchip developer documentation: MCUs tend to integrate CPU, non-volatile program memory, SRAM, and peripherals in one package; process improvements have brought MCU capabilities closer to MPUs.',
        },
      },
      'ti-mcu': {
        title: { zh: 'What is an MCU? — TI Precision Labs（视频与文字稿）', en: 'What is an MCU? — TI Precision Labs (video and transcript)' },
        publisher: { zh: 'Texas Instruments', en: 'Texas Instruments' },
        url: 'https://www.ti.com/en-us/design-development/educational-resources/video/6288198580001',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'TI 官方教学视频与文字稿：MCU 把处理器、易失/非易失存储、I/O 和外设高度集成在一个小封装中，可用于简单或复杂的嵌入式功能。',
          en: 'TI instructional video and transcript: an MCU highly integrates processing, volatile/non-volatile memory, I/O, and peripherals in one small package for simple or complex embedded functions.',
        },
      },
      'ms-iot-device-types': {
        title: { zh: '微控制器和微处理器 — Azure IoT 设备类型概述', en: 'Microcontrollers and microprocessors — Azure IoT device types overview' },
        publisher: { zh: 'Microsoft Learn', en: 'Microsoft Learn' },
        url: 'https://learn.microsoft.com/zh-cn/previous-versions/azure/iot/concepts-iot-device-types',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Microsoft 官方文档：MCU 通常使用 RTOS 或裸机；MPU 通常通过外部组件获得存储和 I/O 能力。用于对照软件与硬件的典型分区。',
          en: 'Microsoft documentation: MCUs typically run an RTOS or bare metal; MPUs usually obtain memory and I/O from external components. Used to contrast typical hardware/software partitions.',
        },
      },
      'synopsys-soc': {
        title: { zh: 'What is a System on a Chip (SoC)?', en: 'What is a System on a Chip (SoC)?' },
        publisher: { zh: 'Synopsys', en: 'Synopsys' },
        url: 'https://www.synopsys.com/glossary/what-is-system-on-a-chip.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Synopsys 术语解释：SoC 把系统所需的多类组件集成到一颗硅片上；组件可包括数据处理单元、嵌入式存储、音视频处理等。',
          en: 'Synopsys glossary: an SoC integrates a system’s essential components onto one piece of silicon; components can include data-processing units, embedded memory, and audio/video processing.',
        },
      },
      'arm-sec-soc': {
        title: { zh: 'Arm Holdings SEC filing — System on Chip 定义', en: 'Arm Holdings SEC filing — System on Chip definition' },
        publisher: { zh: 'Arm Holdings plc（SEC 披露文件）', en: 'Arm Holdings plc (SEC filing)' },
        url: 'https://investors.arm.com/node/6551/html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Arm 的公开监管披露文件：将 SoC 定义为在一颗芯片中组合多个功能块的集成电路。',
          en: 'Arm public filing: defines an SoC as an integrated circuit that combines multiple functional blocks on a single chip.',
        },
      },
      'analog-dsp': {
        title: { zh: "A Beginner's Guide to Digital Signal Processing (DSP)", en: "A Beginner's Guide to Digital Signal Processing (DSP)" },
        publisher: { zh: 'Analog Devices', en: 'Analog Devices' },
        url: 'https://www.analog.com/en/lp/001/beginners-guide-to-dsp.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Analog Devices 官方 DSP 入门资料：DSP 快速执行数学运算，处理经过数字化的声音、音频、视频、温度、压力、位置等信号。',
          en: 'Analog Devices DSP primer: DSPs rapidly perform mathematical operations on digitized signals such as voice, audio, video, temperature, pressure, and position.',
        },
      },
      'analog-sec-dsp': {
        title: { zh: 'Analog Devices SEC filing — Digital Signal Processing Products', en: 'Analog Devices SEC filing — Digital Signal Processing Products' },
        publisher: { zh: 'Analog Devices（SEC 披露文件）', en: 'Analog Devices (SEC filing)' },
        url: 'https://analogdevices.gcs-web.com/node/18316/html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Analog Devices 公开披露文件：可编程 DSP 面向高速数值计算，用于处理数字化的实时信号。',
          en: 'Analog Devices public filing: programmable DSPs are optimized for high-speed numeric calculations on digitized real-time signals.',
        },
      },
      'mathworks-dsp-fpga': {
        title: { zh: 'DSP Functions on FPGAs', en: 'DSP Functions on FPGAs' },
        publisher: { zh: 'MathWorks', en: 'MathWorks' },
        url: 'https://www.mathworks.com/company/technical-articles/dsp-functions-on-fpgas.html',
        kind: 'B', accessed: '2026-12-17',
        note: {
          zh: 'MathWorks 技术文章：DSP 按程序执行算法，而 FPGA 把算法映射为硬件逻辑；用于对比两类实现方式。文章较早（2004 年），只作概念对照。',
          en: 'MathWorks technical article: a DSP steps through its program while an FPGA maps the algorithm into hardware. Older article (2004), used only for the conceptual contrast.',
        },
      },
      'xilinx-fpga': {
        title: { zh: 'What is an FPGA? Field Programmable Gate Array', en: 'What is an FPGA? Field Programmable Gate Array' },
        publisher: { zh: 'AMD（Xilinx）', en: 'AMD (Xilinx)' },
        url: 'https://www.xilinx.com/products/silicon-devices/fpga/what-is-an-fpga.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'AMD/Xilinx 官方页面：FPGA 基于可配置逻辑块（CLB）矩阵和可编程互连，制造后仍可重新编程；现代器件还可包含嵌入式处理器、DSP 块、时钟等。',
          en: 'AMD/Xilinx official page: FPGAs are based on a matrix of configurable logic blocks and programmable interconnects, reprogrammable after manufacturing; modern devices can include embedded processors, DSP blocks, clocking, and more.',
        },
      },
      'intel-fpga': {
        title: { zh: 'FPGA Architecture Overview — Intel oneAPI FPGA Handbook', en: 'FPGA Architecture Overview — Intel oneAPI FPGA Handbook' },
        publisher: { zh: 'Intel', en: 'Intel' },
        url: 'https://www.intel.com/content/www/us/en/docs/oneapi-fpga-add-on/developer-guide/2024-0/fpga-architecture-overview.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'Intel 官方文档：FPGA 由可编程逻辑块网格与专用模块组成；基本逻辑单元可由查找表（LUT）和寄存器构成任意布尔逻辑。',
          en: 'Intel documentation: an FPGA is a grid of programmable logic blocks and specialized blocks; the basic logic unit can build arbitrary Boolean logic from a lookup table and register.',
        },
      },
      'autosar-history': {
        title: { zh: 'History — AUTOSAR', en: 'History — AUTOSAR' },
        publisher: { zh: 'AUTOSAR', en: 'AUTOSAR' },
        url: 'https://www.autosar.org/about/history',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'AUTOSAR 官方历史页：把该伙伴组织描述为 OEM、Tier 1、半导体、软件与工具供应商等组成的联盟，并说明其建立开放汽车软件架构标准的目标。',
          en: 'AUTOSAR official history: describes the partnership as an alliance of OEMs, Tier 1 suppliers, semiconductor, software, and tool suppliers, and its goal of an open automotive software architecture standard.',
        },
      },
      'autosar-core-partners': {
        title: { zh: 'Core Partner — AUTOSAR', en: 'Core Partner — AUTOSAR' },
        publisher: { zh: 'AUTOSAR', en: 'AUTOSAR' },
        url: 'https://www.autosar.org/about/partners/core-partner',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'AUTOSAR 官方核心伙伴页：记载 2003 年 7 月的创始成员，以及 Toyota、General Motors 随后加入的时间。',
          en: 'AUTOSAR official core-partner page: founding members in July 2003 and the later additions of Toyota and General Motors.',
        },
      },
      'autosar-classic': {
        title: { zh: 'AUTOSAR Classic Platform', en: 'AUTOSAR Classic Platform' },
        publisher: { zh: 'AUTOSAR', en: 'AUTOSAR' },
        url: 'https://www.autosar.org/standards/classic-platform/',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'AUTOSAR 官方标准页：Classic Platform 面向微控制器上的深度嵌入式系统，最高抽象层级分为 Application、RTE、BSW 三层。',
          en: 'AUTOSAR official standard page: Classic Platform targets deeply embedded systems on microcontrollers with Application, RTE, and BSW layers at the highest abstraction level.',
        },
      },
      'autosar-adaptive': {
        title: { zh: 'AUTOSAR Adaptive Platform', en: 'AUTOSAR Adaptive Platform' },
        publisher: { zh: 'AUTOSAR', en: 'AUTOSAR' },
        url: 'https://www.autosar.org/standards/adaptive-platform',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'AUTOSAR 官方标准页：Adaptive Platform 为微处理器系统上的汽车应用规定运行时环境，基于 POSIX 操作系统。',
          en: 'AUTOSAR official standard page: Adaptive Platform specifies a runtime environment for automotive applications on microprocessor systems, built on POSIX operating systems.',
        },
      },
      'vector-autosar': {
        title: { zh: 'Standardized Software Architecture for ECUs', en: 'Standardized Software Architecture for ECUs' },
        publisher: { zh: 'Vector Informatik', en: 'Vector Informatik' },
        url: 'https://www.vector.com/en/industries/automotive/application-areas/autosar-standard/',
        kind: 'B', accessed: '2026-12-17',
        note: {
          zh: 'Vector 的 AUTOSAR 技术概览：介绍 Classic 与 Adaptive 的定位差异、2017 年新增 Adaptive，以及作为工具供应商参与生态的角色。',
          en: 'Vector’s AUTOSAR overview: contrasts Classic and Adaptive, notes Adaptive was added in 2017, and describes its role as a tool supplier in the ecosystem.',
        },
      },
      'mathworks-autosar': {
        title: { zh: 'What is AUTOSAR? — AUTOSAR Blockset Documentation', en: 'What is AUTOSAR? — AUTOSAR Blockset Documentation' },
        publisher: { zh: 'MathWorks', en: 'MathWorks' },
        url: 'https://www.mathworks.com/help/autosar/ug/what-is-autosar.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'MathWorks 官方文档：介绍 AUTOSAR 的组织属性、Classic/Adaptive 平台、三层架构，以及不同 ECU 在同一车内互操作的事实。',
          en: 'MathWorks documentation: the partnership, the Classic and Adaptive platforms, the Classic three-layer architecture, and interoperability of ECU types within one vehicle.',
        },
      },
      'iso-26262': {
        title: { zh: 'ISO 26262-1:2018 — Road vehicles: Functional safety — Part 1: Vocabulary', en: 'ISO 26262-1:2018 — Road vehicles: Functional safety — Part 1: Vocabulary' },
        publisher: { zh: 'ISO', en: 'ISO' },
        url: 'https://www.iso.org/standard/68383.html',
        kind: 'A', accessed: '2026-12-17',
        note: {
          zh: 'ISO 官方页面：道路车辆功能安全标准。用于区分“功能安全标准”与 AUTOSAR 软件架构标准，不能互相替代。',
          en: 'ISO official page for road-vehicle functional safety. Used to distinguish the safety standard from the AUTOSAR software-architecture standard.',
        },
      },
    }

    const ENTRIES = {
      'basics/what-is-embedded': {
        id: 'what-is-embedded',
        verifiedAt: '2026-12-17',
        readingMinutes: 6,
        summary: {
          zh: '嵌入式系统是把计算机硬件与软件嵌入到更大的设备或系统中、为特定任务服务的系统。它通常要与真实世界中的传感器、执行器等部件协作，并受实时性、功耗、成本、尺寸和可靠性等条件约束。',
          en: 'An embedded system is computer hardware and software embedded in a larger device or system to perform a specific task. It usually works with sensors and actuators in the real world and is shaped by constraints such as timing, power, cost, size, and reliability.',
        },
        sections: [
          {
            id: 'definition',
            title: { zh: '一句话定义', en: 'In one sentence' },
            blocks: [
              {
                type: 'paragraph',
                text: {
                  zh: 'Arm 的开发者文档把嵌入式系统概括为：为执行某一特定任务而设计的计算机硬件及其软件。它举的例子包括机顶盒、智能卡、路由器、磁盘驱动器、打印机、汽车发动机管理系统、MP3 播放器和复印机。与一般意义上的通用计算机不同，它不以运行广泛的通用软件为主要目标。',
                  en: 'Arm’s developer documentation summarizes an embedded system as computer hardware running software designed to perform a specific task. Its examples include TV set-top boxes, smartcards, routers, disk drives, printers, automobile engine-management systems, MP3 players, and photocopiers. Unlike a general-purpose computer, it is not mainly intended to run a wide range of general-purpose software.',
                },
                cites: ['arm-embedded'],
              },
              {
                type: 'paragraph',
                text: {
                  zh: '卡内基梅隆大学软件工程研究所（CMU/SEI）的 1987 年技术报告从系统边界给出了互补定义：嵌入式计算机系统由微处理器和驻留软件组成，是更大系统中不可分割的一部分，而大系统的主要目的不一定是计算；嵌入式部分为整个系统提供实时计算、通信和控制功能。',
                  en: 'A 1987 technical report from Carnegie Mellon’s Software Engineering Institute offers a complementary view from the system boundary: an embedded computer system consists of microprocessors and resident software, is an integral part of a larger system whose primary purpose is not necessarily computation, and provides real-time computation, communication, and control for that larger system.',
                },
                cites: ['sei-1987'],
              },
              {
                type: 'paragraph',
                text: {
                  zh: '把两个定义放在一起，可以得到一个稳妥的理解：嵌入式不是某个芯片型号，也不是“没有屏幕的电脑”，而是计算机作为部件服务于更大系统的一种角色。',
                  en: 'Together, the two definitions suggest a careful reading: “embedded” is not a chip model or a computer without a screen. It describes a role in which computing serves as a component of a larger system.',
                },
                cites: ['arm-embedded', 'sei-1987'],
              },
            ],
          },
          {
            id: 'three-traits',
            title: { zh: '抓住三个关键特征', en: 'Three traits to hold onto' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: '专用任务：围绕某类设备功能或一项具体任务定制，而不是以运行各种通用软件为目标。',
                      en: 'A dedicated task: built around a class of device functions or a specific job rather than around running arbitrary general-purpose software.',
                    },
                    cites: ['arm-embedded'],
                  },
                  {
                    text: {
                      zh: '作为更大系统的一部分：常与传感器、执行器、显示或记录设备等子系统并行协作，为整个系统提供计算、通信或控制。',
                      en: 'Part of a larger system: it commonly works alongside sensors, actuators, displays, or recording devices and provides computation, communication, or control for the whole.',
                    },
                    cites: ['sei-1987'],
                  },
                  {
                    text: {
                      zh: '软硬件可裁剪，并受资源与环境约束：实际设计往往要在功能、可靠性、成本、体积、功耗和环境适应性之间做取舍。',
                      en: 'Tailored hardware and software under real constraints: designs typically trade off function, reliability, cost, size, power, and environmental fit.',
                    },
                    cites: ['kepu-embedded'],
                  },
                ],
              },
            ],
          },
          {
            id: 'not-one-shape',
            title: { zh: '它不只有一种样子', en: 'More than one shape' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: '硬件跨度很大：Arm 文档既举出由简单 8 位微处理器或单片机实现的设备，也举出路由器、汽车发动机管理等系统；ST 的资料则说明，需要外部存储器和外设、常用于运行 Linux 的 MPU 同样广泛用于嵌入式设备。',
                      en: 'Hardware spans a wide range: Arm cites devices built around simple 8-bit microprocessors or microcontrollers as well as routers and engine-management systems; ST explains that MPUs—typically needing external memory and peripherals and often running Linux—are also common in embedded devices.',
                    },
                    cites: ['arm-embedded', 'st-mcu-mpu'],
                  },
                  {
                    text: {
                      zh: '软件形态也不止一种：微软的 IoT 文档指出 MCU 通常运行 RTOS 或裸机程序；ST 的资料提到 MPU 常用于运行 Linux；TI 则强调 MCU 可以完成从简单到复杂的功能。',
                      en: 'Software forms vary too: Microsoft’s IoT documentation notes that MCUs typically run an RTOS or bare-metal code; ST notes that MPUs commonly run Linux; TI emphasizes that MCUs can perform both simple and complex functions.',
                    },
                    cites: ['ms-iot-device-types', 'st-mcu-mpu', 'ti-mcu'],
                  },
                  {
                    text: {
                      zh: '“嵌入式 ≠ 单片机”：MCU 是最常见的实现形态之一，但 MCU、MPU、SoC、DSP、FPGA 以及它们的组合都可以构成嵌入式系统。',
                      en: '“Embedded” is not a synonym for MCU: a microcontroller is one common implementation, but MCUs, MPUs, SoCs, DSPs, FPGAs, and combinations of them can all form embedded systems.',
                    },
                    cites: ['arm-embedded', 'st-mcu-mpu', 'synopsys-soc'],
                  },
                ],
              },
            ],
          },
          {
            id: 'vs-general',
            title: { zh: '和通用计算机怎么区分', en: 'How it differs from a general-purpose computer' },
            blocks: [
              {
                type: 'paragraph',
                text: {
                  zh: 'Arm 的对比很直接：通用计算机面向广泛的软件和通用输入输出；嵌入式系统则为特定任务而设计，通常作为某个更大系统的一部分存在。这个区分看的是系统定位与使用方式，而不是处理器主频、屏幕大小或操作系统名称。',
                  en: 'Arm’s contrast is direct: a general-purpose computer is meant for a wide range of software and general input/output, while an embedded system is designed for a specific task and usually exists as part of a larger system. The distinction is about role and use, not clock speed, screen size, or the name of the operating system.',
                },
                cites: ['arm-embedded', 'sei-1987'],
              },
            ],
          },
        ],
        verification: [
          {
            text: {
              zh: '核心定义：Arm 开发者文档与 CMU/SEI 技术报告相互独立且在关键点上一致——为特定任务服务、作为更大系统的组成部分、承担实时计算与通信或控制。',
              en: 'Core definition: Arm developer documentation and the CMU/SEI technical report are independent and agree on the key points—a specific task, a component of a larger system, and real-time computation, communication, or control.',
            },
            cites: ['arm-embedded', 'sei-1987'],
          },
          {
            text: {
              zh: '运行形态：ST、TI 与 Microsoft Learn 的资料分别印证了 MCU/MPU 的集成差异，以及 RTOS、裸机、Linux 等不同软件形态的并存。',
              en: 'Forms: ST, TI, and Microsoft Learn corroborate the integration differences between MCUs and MPUs and the coexistence of RTOS, bare-metal, and Linux software forms.',
            },
            cites: ['st-mcu-mpu', 'ti-mcu', 'ms-iot-device-types'],
          },
          {
            text: {
              zh: '辅助来源：“科普中国”补充了成本、体积、功耗、可靠性等约束；它是科普资料（B 级），只用于补充表述，不单独支撑核心定义。',
              en: 'Supporting source: the Chinese science-popularization article adds the constraint framing (cost, size, power, reliability). It is a B-level source used only as support, not as the basis of the definition.',
            },
            cites: ['kepu-embedded'],
          },
          {
            text: {
              zh: '局限：SEI 报告发表于 1987 年，用于定义对照与历史连续性，不代表当前市场规模或产品现状；本条目不含市场份额、性能排名或具体实时性指标。',
              en: 'Limits: the SEI report dates from 1987 and is used for definition and historical continuity, not current markets or products. This entry contains no market share, performance ranking, or specific real-time metric.',
            },
            cites: ['sei-1987'],
          },
        ],
        sources: ['arm-embedded', 'sei-1987', 'kepu-embedded', 'st-mcu-mpu', 'ms-iot-device-types', 'ti-mcu'],
      },

      'basics/mcu-mpu-soc': {
        id: 'mcu-mpu-soc',
        verifiedAt: '2026-12-17',
        readingMinutes: 8,
        summary: {
          zh: 'MCU、MPU、SoC、DSP 与 FPGA 不是同一层级的互斥分类：MCU 与 MPU 侧重处理器系统的集成形态，SoC 强调单芯片集成，DSP 与 FPGA 侧重信号计算或可编程硬件实现。现代芯片经常把这些能力组合在一起。',
          en: 'MCU, MPU, SoC, DSP, and FPGA are not mutually exclusive classes at one level: MCUs and MPUs describe integration patterns of processor systems, SoC emphasizes single-chip integration, and DSPs and FPGAs focus on signal computation or programmable hardware. Modern chips often combine these capabilities.',
        },
        sections: [
          {
            id: 'quick-map',
            title: { zh: '先用一张表认清分工', en: 'A quick map' },
            blocks: [
              {
                type: 'paragraph',
                text: {
                  zh: '这些术语从不同角度描述同一颗芯片或同一类计算资源。“常见强项”一列是工程性的归纳，不是性能排名，也不是互斥的产品目录。',
                  en: 'These terms describe the same chip or class of compute resource from different angles. The “typical strength” column is an engineering summary, not a performance ranking or a set of mutually exclusive product categories.',
                },
              },
              {
                type: 'table',
                headers: [
                  { zh: '名称', en: 'Term' },
                  { zh: '它是什么', en: 'What it is' },
                  { zh: '常见强项或位置', en: 'Typical strength or role' },
                ],
                rows: [
                  {
                    cells: [
                      { zh: 'MCU（微控制器）', en: 'MCU (microcontroller)' },
                      {
                        zh: '把处理器核心、程序与数据存储器、I/O 和外设集成到一颗芯片或封装中的单片计算机。TI 强调它是高度集成的小型计算机；Microchip 指出 MCU 的典型特征还包括非易失性程序存储和 SRAM。',
                        en: 'A single-chip computer that integrates a processor core, program and data memory, I/O, and peripherals in one chip or package. TI calls it a highly integrated small computer; Microchip highlights non-volatile program memory and SRAM as typical.',
                      },
                      {
                        zh: '控制、接口与实时任务；对集成度、成本和功耗敏感的嵌入式设计。ST 把 MCU 描述为面向嵌入式设计中特定控制功能的紧凑集成电路。',
                        en: 'Control, interfacing, and real-time tasks; embedded designs sensitive to integration, cost, and power. ST describes an MCU as a compact IC for specific control functions in embedded designs.',
                      },
                    ],
                    cites: ['st-mcu-mpu', 'microchip-mcu-mpu', 'ti-mcu'],
                  },
                  {
                    cells: [
                      { zh: 'MPU（微处理器）', en: 'MPU (microprocessor)' },
                      {
                        zh: '通常需要外部存储器和外设的处理器；ST 指出这类器件常用于运行 Linux 等操作系统的工业计算机和高级嵌入式设备。',
                        en: 'A processor that typically needs external memory and peripherals; ST notes it is often used in industrial computers and advanced embedded devices running operating systems such as Linux.',
                      },
                      {
                        zh: '较完整的操作系统环境、应用处理与更高算力需求。ST 与 Microchip 都指出 MPU 的集成度较低、处理能力通常高于典型 MCU。',
                        en: 'Richer operating-system environments, application processing, and higher compute needs. ST and Microchip both note lower integration and generally higher processing capability than typical MCUs.',
                      },
                    ],
                    cites: ['st-mcu-mpu', 'microchip-mcu-mpu'],
                  },
                  {
                    cells: [
                      { zh: 'SoC（系统级芯片）', en: 'SoC (system on chip)' },
                      {
                        zh: '把系统所需的多个功能模块集成到一颗硅片上的集成电路。Synopsys 列举的组件可包括数据处理单元、嵌入式存储、音视频处理等；Arm 的 SEC 披露文件也使用“在一颗芯片中组合多个功能块”的定义。',
                        en: 'An IC that integrates many functional blocks of a system on one piece of silicon. Synopsys lists data-processing units, embedded memory, and audio/video processing among possible components; Arm’s SEC filing also defines it as combining multiple functional blocks on one chip.',
                      },
                      {
                        zh: '需要高集成度的应用处理器和复杂系统；一颗 SoC 中可以组合通用处理单元、专用加速器、存储与 I/O。这个术语描述的是集成尺度，而不是与 MCU 互斥的单一品类。',
                        en: 'Highly integrated application processors and complex systems; one SoC can combine general-purpose processing, accelerators, memory, and I/O. The term describes an integration scale, not a single category exclusive with MCU.',
                      },
                    ],
                    cites: ['synopsys-soc', 'arm-sec-soc'],
                  },
                  {
                    cells: [
                      { zh: 'DSP（数字信号处理器）', en: 'DSP (digital signal processor)' },
                      {
                        zh: '面向数字信号处理优化的处理器或计算单元。Analog Devices 说明 DSP 会快速执行加、减、乘等数学运算，以处理音频、视频、通信、温度、压力、位置等被数字化的信号。',
                        en: 'A processor or compute block optimized for digital signal processing. Analog Devices explains that DSPs rapidly perform add, subtract, multiply, and other math on digitized voice, audio, video, communications, temperature, pressure, position, and other signals.',
                      },
                      {
                        zh: '音频、视频、通信、控制等信号处理负载；可作为独立处理器，也可以作为更大芯片中的 DSP 核或加速块。MathWorks 将 DSP 描述为按程序执行算法，而 FPGA 把算法映射为硬件。',
                        en: 'Signal-processing workloads in audio, video, communications, and control; it may be a standalone processor or a DSP core/accelerator inside a larger chip. MathWorks describes a DSP as executing an algorithm through a program, while an FPGA maps it into hardware.',
                      },
                    ],
                    cites: ['analog-dsp', 'analog-sec-dsp', 'mathworks-dsp-fpga', 'xilinx-fpga'],
                  },
                  {
                    cells: [
                      { zh: 'FPGA（现场可编程门阵列）', en: 'FPGA (field-programmable gate array)' },
                      {
                        zh: '由可配置逻辑块矩阵与可编程互连组成、制造后仍可重新配置的半导体器件。Intel 说明其基本单元由查找表（LUT）与寄存器构成；AMD/Xilinx 指出现代 FPGA 还可包含嵌入式处理器、DSP 块、时钟等资源。',
                        en: 'A semiconductor device built from a matrix of configurable logic blocks and programmable interconnects that remains reconfigurable after manufacturing. Intel describes lookup tables and registers as basic elements; AMD/Xilinx notes modern FPGAs may include embedded processors, DSP blocks, clocking, and more.',
                      },
                      {
                        zh: '自定义数字逻辑、并行数据通路、特殊接口与原型验证；它用可编程硬件逻辑实现功能，而不只是顺序执行一段程序。',
                        en: 'Custom digital logic, parallel data paths, specialized interfaces, and prototyping; it implements functions with programmable hardware logic rather than only stepping through a program.',
                      },
                    ],
                    cites: ['xilinx-fpga', 'intel-fpga', 'mathworks-dsp-fpga'],
                  },
                ],
              },
            ],
          },
          {
            id: 'blurry-boundaries',
            title: { zh: '三条模糊的边界', en: 'Three blurry boundaries' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: 'MCU 与 MPU 的分界不等于 8/32/64 位。Microchip 指出两者的主要差别在于集成度、成本、处理能力与外设配置，而且随着制程进步，MCU 的处理能力已经更接近 MPU。',
                      en: 'The MCU/MPU boundary is not an 8/32/64-bit boundary. Microchip points to integration, cost, processing capability, and peripherals, and notes that process improvements have brought MCU capabilities closer to MPUs.',
                    },
                    cites: ['microchip-mcu-mpu'],
                  },
                  {
                    text: {
                      zh: 'SoC 不是 MCU 的同级替代品。SoC 描述的是单芯片集成多个功能模块；MCU 描述的是集成 CPU、存储、I/O 与外设的单片计算机。随着集成度提高，这两个视角会在具体产品上重叠。',
                      en: 'SoC is not a same-level replacement for MCU. SoC describes integrating many functional blocks on one chip; MCU describes a single-chip computer with CPU, memory, I/O, and peripherals. As integration rises, the two views overlap in real products.',
                    },
                    cites: ['synopsys-soc', 'st-mcu-mpu', 'microchip-mcu-mpu'],
                  },
                  {
                    text: {
                      zh: 'DSP 与 FPGA 不是同一种编程模型。MathWorks 的对比是：DSP 通常按程序一步步执行，而 FPGA 在硬件层面映射整个算法；两者也都可以被集成进更大的 SoC 或板级系统。',
                      en: 'A DSP and an FPGA do not share one programming model. MathWorks contrasts a DSP stepping through a program with an FPGA mapping the algorithm at the hardware level; both can also be integrated into a larger SoC or board.',
                    },
                    cites: ['mathworks-dsp-fpga', 'analog-dsp', 'xilinx-fpga'],
                  },
                ],
              },
            ],
          },
          {
            id: 'choosing-questions',
            title: { zh: '选型时可以先问什么', en: 'Questions to ask when choosing' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: '主要任务是控制电机、传感器、电源与接口，并且对体积、成本和实时响应敏感？先看 MCU。',
                      en: 'Is the main job controlling motors, sensors, power, and interfaces while being sensitive to size, cost, and real-time response? Start with an MCU.',
                    },
                    cites: ['st-mcu-mpu', 'ti-mcu'],
                  },
                  {
                    text: {
                      zh: '需要运行完整操作系统、连接显示或网络，或者承载较重的应用处理？先看 MPU 或应用处理器 SoC。',
                      en: 'Do you need a full operating system, display or network connectivity, or heavier application processing? Look at an MPU or an application-processor SoC.',
                    },
                    cites: ['st-mcu-mpu', 'synopsys-soc'],
                  },
                  {
                    text: {
                      zh: '核心负载是滤波、FFT、音频、视频或通信等数字信号运算？考虑 DSP 或带 DSP 加速的 MCU/SoC。',
                      en: 'Is the core load filtering, FFT, audio, video, or communications math? Consider a DSP or an MCU/SoC with DSP acceleration.',
                    },
                    cites: ['analog-dsp', 'mathworks-dsp-fpga'],
                  },
                  {
                    text: {
                      zh: '需要自定义并行硬件逻辑、特殊接口时序或可重新配置的硬件加速？考虑 FPGA 或集成了处理器硬核的自适应 SoC。',
                      en: 'Do you need custom parallel logic, unusual interface timing, or reconfigurable hardware acceleration? Consider an FPGA or an adaptive SoC with embedded processor hard cores.',
                    },
                    cites: ['xilinx-fpga', 'intel-fpga', 'mathworks-dsp-fpga'],
                  },
                  {
                    text: {
                      zh: '以上只是入门级的选型直觉，不是性能排名或唯一答案；实际决策还要同时评估功耗、成本、软件生态、供货与团队能力。',
                      en: 'These are entry-level heuristics, not a ranking or a single answer. Real decisions also weigh power, cost, software ecosystem, supply, and team capability.',
                    },
                  },
                ],
              },
            ],
          },
        ],
        verification: [
          {
            text: {
              zh: 'MCU 的“处理器 + 程序/数据存储 + I/O + 外设，单芯片集成”由 ST、Microchip、TI 三份厂商官方资料相互印证。',
              en: 'The MCU characterization—processor plus program/data memory, I/O, and peripherals integrated on one chip—is corroborated by official ST, Microchip, and TI material.',
            },
            cites: ['st-mcu-mpu', 'microchip-mcu-mpu', 'ti-mcu'],
          },
          {
            text: {
              zh: 'MPU 通常依赖外部存储与外设、常用于 Linux 等操作系统：ST、Microchip 与 Microsoft Learn 的资料方向一致。',
              en: 'MPUs typically rely on external memory and peripherals and are often used with operating systems such as Linux: ST, Microchip, and Microsoft Learn agree on the direction.',
            },
            cites: ['st-mcu-mpu', 'microchip-mcu-mpu', 'ms-iot-device-types'],
          },
          {
            text: {
              zh: 'SoC 的单芯片多模块集成定义：Synopsys 术语页与 Arm 的 SEC 披露文件一致。',
              en: 'The SoC definition—multiple functional blocks integrated on one chip—matches between Synopsys and Arm’s SEC filing.',
            },
            cites: ['synopsys-soc', 'arm-sec-soc'],
          },
          {
            text: {
              zh: 'DSP 与 FPGA 的定位由 Analog Devices、MathWorks、AMD/Xilinx、Intel 的技术资料对照；没有引用性能对比、价格或市场份额。',
              en: 'The roles of DSPs and FPGAs are checked against Analog Devices, MathWorks, AMD/Xilinx, and Intel technical material; no performance comparison, price, or market share is asserted.',
            },
            cites: ['analog-dsp', 'analog-sec-dsp', 'mathworks-dsp-fpga', 'xilinx-fpga', 'intel-fpga'],
          },
          {
            text: {
              zh: '局限：本条目不提供具体型号、性能跑分、价格或市场份额；这些数据变化快，应在后续条目里按日期单独核验。',
              en: 'Limits: this entry gives no specific part numbers, benchmark scores, prices, or market shares; those change quickly and require separate dated verification.',
            },
          },
        ],
        sources: ['st-mcu-mpu', 'microchip-mcu-mpu', 'ti-mcu', 'ms-iot-device-types', 'synopsys-soc', 'arm-sec-soc', 'analog-dsp', 'analog-sec-dsp', 'mathworks-dsp-fpga', 'xilinx-fpga', 'intel-fpga'],
      },

      'automotive/autosar-overview': {
        id: 'autosar-overview',
        verifiedAt: '2026-12-17',
        readingMinutes: 8,
        summary: {
          zh: 'AUTOSAR（AUTomotive Open System ARchitecture）是一个由整车厂、供应商、半导体与软件/工具公司共同推动的汽车软件架构标准伙伴组织。它用 Classic Platform 与 Adaptive Platform 等规范，推动汽车电子电气软件的标准化、复用与互操作；它不是某一家公司的产品，也不是单一一个操作系统。',
          en: 'AUTOSAR (AUTomotive Open System ARchitecture) is a partnership of vehicle manufacturers, suppliers, and semiconductor/software/tool companies that develops automotive software-architecture standards. Its Classic and Adaptive platforms pursue standardization, reuse, and interoperability of automotive E/E software; it is not one company’s product or a single operating system.',
        },
        sections: [
          {
            id: 'what-and-who',
            title: { zh: '它是什么，由谁推动', en: 'What it is and who drives it' },
            blocks: [
              {
                type: 'paragraph',
                text: {
                  zh: 'AUTOSAR 的全称是 AUTomotive Open System ARchitecture。MathWorks 将其描述为整车制造商、供应商以及电子、半导体与软件行业公司共同参与的国际开发伙伴组织，其标准旨在实现汽车软件的标准化、复用与互操作。AUTOSAR 官方历史页同样把它描述为 OEM、Tier 1 供应商、半导体、软件与工具供应商等组成的联盟。',
                  en: 'AUTOSAR stands for AUTomotive Open System ARchitecture. MathWorks describes it as a worldwide development partnership of vehicle manufacturers, suppliers, and companies in electronics, semiconductors, and software, with standards intended to enable software standardization, reuse, and interoperability. AUTOSAR’s official history describes it as an alliance of OEMs, Tier 1 suppliers, semiconductor, software, and tool suppliers.',
                },
                cites: ['mathworks-autosar', 'autosar-history'],
              },
              {
                type: 'paragraph',
                text: {
                  zh: 'AUTOSAR 于 2003 年 7 月由 BMW、Robert Bosch、AUMOVIO（原 Continental）、Mercedes-Benz（原 Daimler-Benz、DaimlerChrysler）、Siemens VDO 与 Volkswagen 成立，目标是推动汽车电子电气（E/E）架构的开放产业标准；Toyota 于 2003 年 12 月、General Motors 于 2004 年 11 月加入核心伙伴。Vector 的资料也将 AUTOSAR 描述为 2003 年发起的全球倡议。',
                  en: 'AUTOSAR was founded in July 2003 by BMW, Robert Bosch, AUMOVIO (formerly Continental), Mercedes-Benz (formerly Daimler-Benz, then DaimlerChrysler), Siemens VDO, and Volkswagen to promote an open industry standard for automotive E/E architecture. Toyota joined as a core partner in December 2003, and General Motors in November 2004. Vector also describes AUTOSAR as a global initiative started in 2003.',
                },
                cites: ['autosar-core-partners', 'vector-autosar'],
              },
            ],
          },
          {
            id: 'problem',
            title: { zh: '它主要解决什么问题', en: 'What problem it targets' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: '推动标准化、复用与互操作：MathWorks 把 AUTOSAR 标准的目标概括为让汽车软件可标准化、可复用并可互操作。',
                      en: 'Standardization, reuse, and interoperability: MathWorks summarizes the AUTOSAR standard’s goal as making automotive software standardized, reusable, and interoperable.',
                    },
                    cites: ['mathworks-autosar'],
                  },
                  {
                    text: {
                      zh: '应对整车电子电气复杂度上升：Vector 把 AUTOSAR 描述为面向 ECU 软件的参考架构，以应对车辆中不断增加的软件与电子系统复杂度。',
                      en: 'Managing rising E/E complexity: Vector describes AUTOSAR as a reference architecture for ECU software that addresses increasing vehicle electronics and software complexity.',
                    },
                    cites: ['vector-autosar'],
                  },
                  {
                    text: {
                      zh: '让软件组件少依赖具体 ECU：在 Classic Platform 中，软件组件通过运行时环境（RTE）通信，因此可以独立于某个特定 ECU 和其他软件组件。',
                      en: 'Reducing dependence on a specific ECU: in the Classic Platform, software components communicate through the Runtime Environment (RTE), letting them stay independent of a particular ECU and of other components.',
                    },
                    cites: ['mathworks-autosar', 'vector-autosar'],
                  },
                  {
                    text: {
                      zh: '产业链共同制定：它不是由某一家芯片公司或软件公司单独发布的私有规范，而是整车厂、Tier 1、半导体、软件与工具供应商共同参与的标准工作。',
                      en: 'Developed across the supply chain: it is not a private specification from one silicon or software company but standards work involving OEMs, Tier 1 suppliers, semiconductor vendors, software vendors, and tool suppliers.',
                    },
                    cites: ['autosar-history'],
                  },
                ],
              },
            ],
          },
          {
            id: 'platforms',
            title: { zh: '两大平台：Classic 与 Adaptive', en: 'Two platforms: Classic and Adaptive' },
            blocks: [
              {
                type: 'paragraph',
                text: {
                  zh: 'AUTOSAR 官方对 Classic Platform 的说明是：它是一套分层软件架构，适用于对可预测性、功能安全、信息安全与响应能力要求很高的深度嵌入式系统；在微控制器上运行时，最高抽象层级分为应用层（Application）、运行时环境（RTE）和基础软件（BSW）三层。Adaptive Platform 的官方说明是：它为微处理器系统上的汽车应用规定运行时环境，并运行在 POSIX 操作系统上。',
                  en: 'AUTOSAR’s official description of the Classic Platform is a layered software architecture for deeply embedded systems with high demands on predictability, functional safety, security, and responsiveness; at the highest abstraction level it divides software running on a microcontroller into Application, Runtime Environment (RTE), and Basic Software (BSW). The official Adaptive Platform description specifies a runtime environment for automotive applications on microprocessor systems and runs on POSIX operating systems.',
                },
                cites: ['autosar-classic', 'autosar-adaptive'],
              },
              {
                type: 'table',
                headers: [
                  { zh: '观察维度', en: 'Aspect' },
                  { zh: 'Classic Platform', en: 'Classic Platform' },
                  { zh: 'Adaptive Platform', en: 'Adaptive Platform' },
                ],
                rows: [
                  {
                    cells: [
                      { zh: '面向的硬件', en: 'Target hardware' },
                      { zh: '资源受限的微控制器与实时应用。', en: 'Resource-constrained microcontrollers and real-time applications.' },
                      { zh: '高性能计算 ECU 与微处理器系统。', en: 'High-performance computing ECUs and microprocessor systems.' },
                    ],
                    cites: ['vector-autosar', 'autosar-adaptive'],
                  },
                  {
                    cells: [
                      { zh: '架构风格', en: 'Architecture style' },
                      {
                        zh: '分层架构：Application / RTE / BSW；软件组件通过 RTE 通信，RTE 还提供应用软件与基础软件之间的通信。',
                        en: 'Layered architecture: Application / RTE / BSW; software components communicate through the RTE, which also mediates communication between application and basic software.',
                      },
                      {
                        zh: '面向服务的架构（SOA）；官方定位为微处理器系统上的运行时环境，基于 POSIX 操作系统。',
                        en: 'Service-oriented architecture (SOA); officially a runtime environment for microprocessor systems built on POSIX operating systems.',
                      },
                    ],
                    cites: ['autosar-classic', 'mathworks-autosar', 'autosar-adaptive', 'vector-autosar'],
                  },
                  {
                    cells: [
                      { zh: '典型用途', en: 'Typical uses' },
                      {
                        zh: '硬实时与安全约束下的传统 ECU 应用，如动力总成、底盘、车身与内饰电子。',
                        en: 'Hard real-time, safety-constrained ECU applications such as powertrain, chassis, body, and interior electronics.',
                      },
                      {
                        zh: '高性能、计算密集或服务化的应用，如高度自动驾驶、OTA 更新、Car-to-X 等。',
                        en: 'High-performance, compute-intensive, or service-based applications such as highly automated driving, OTA updates, and Car-to-X.',
                      },
                    ],
                    cites: ['mathworks-autosar', 'vector-autosar'],
                  },
                ],
              },
              {
                type: 'paragraph',
                text: {
                  zh: 'MathWorks 文档还指出，Classic、Adaptive 与非 AUTOSAR ECU 可以在同一辆车内互操作；因此它们是面向不同约束的平台，而不是简单的版本新旧关系。',
                  en: 'MathWorks also states that Classic, Adaptive, and non-AUTOSAR ECUs can interoperate within one vehicle. They target different constraints rather than forming a simple old-versus-new sequence.',
                },
                cites: ['mathworks-autosar'],
              },
            ],
          },
          {
            id: 'misreadings',
            title: { zh: '容易误解的地方', en: 'Common misreadings' },
            blocks: [
              {
                type: 'bullets',
                items: [
                  {
                    text: {
                      zh: 'AUTOSAR 不是一款单一软件产品，而是一套由多家厂商分别实现的规范与标准体系；Vector 等工具与基础软件供应商是生态中的实现方与合作伙伴。',
                      en: 'AUTOSAR is not one software product but a set of specifications implemented by many suppliers; Vector and other tool and basic-software vendors are implementers and partners in the ecosystem.',
                    },
                    cites: ['vector-autosar', 'autosar-history'],
                  },
                  {
                    text: {
                      zh: 'AUTOSAR 不只有 Classic：Vector 的资料指出，AUTOSAR 伙伴于 2017 年新增了基于 POSIX 操作系统的 Adaptive Platform，面向高性能与服务化应用。',
                      en: 'AUTOSAR is not only Classic: Vector notes that the partnership added the POSIX-based Adaptive Platform in 2017 for high-performance and service-oriented applications.',
                    },
                    cites: ['vector-autosar', 'autosar-adaptive'],
                  },
                  {
                    text: {
                      zh: 'AUTOSAR 不等于功能安全认证：AUTOSAR 是软件架构标准，ISO 26262 是道路车辆功能安全标准；例如 MathWorks 说明其工具可在 AUTOSAR 开发流程中另行按 ISO 26262 进行资格认证，两者不能混同。',
                      en: 'AUTOSAR is not the same as functional-safety certification: AUTOSAR is a software-architecture standard, while ISO 26262 is a road-vehicle functional-safety standard. MathWorks, for example, notes that its tooling can be separately qualified for ISO 26262 in an AUTOSAR workflow; the two should not be conflated.',
                    },
                    cites: ['mathworks-autosar', 'iso-26262'],
                  },
                ],
              },
            ],
          },
        ],
        verification: [
          {
            text: {
              zh: '联盟属性与成立时间：AUTOSAR 官方核心伙伴页给出 2003 年 7 月与创始成员；Vector 与 MathWorks 对“2003 年发起、由多家企业组成的伙伴组织”的描述一致。',
              en: 'Partnership and founding: AUTOSAR’s official core-partner page gives July 2003 and the founding members; Vector and MathWorks agree that it is a multi-company partnership started in 2003.',
            },
            cites: ['autosar-core-partners', 'vector-autosar', 'mathworks-autosar'],
          },
          {
            text: {
              zh: 'Classic 的三层架构（Application / RTE / BSW）：AUTOSAR 官网、MathWorks 文档与 Vector 技术资料相互印证。',
              en: 'The Classic three-layer architecture (Application / RTE / BSW) is corroborated by AUTOSAR, MathWorks, and Vector.',
            },
            cites: ['autosar-classic', 'mathworks-autosar', 'vector-autosar'],
          },
          {
            text: {
              zh: 'Adaptive 的 POSIX 基础、SOA / 高性能定位与 2017 年新增：AUTOSAR 官网、Vector 与 MathWorks 的资料一致。',
              en: 'Adaptive’s POSIX base, SOA/high-performance role, and 2017 addition are consistent across AUTOSAR, Vector, and MathWorks.',
            },
            cites: ['autosar-adaptive', 'vector-autosar', 'mathworks-autosar'],
          },
          {
            text: {
              zh: '局限：本条目未展开具体 AUTOSAR 规范版本、配置流程、工具链比较或认证细节；这些内容需要按规范版本与日期单独调研。',
              en: 'Limits: this entry does not cover specific AUTOSAR specification releases, configuration workflows, toolchain comparisons, or certification details; those require separate research tied to a version and date.',
            },
          },
        ],
        sources: ['autosar-history', 'autosar-core-partners', 'autosar-classic', 'autosar-adaptive', 'vector-autosar', 'mathworks-autosar', 'iso-26262'],
      },
    }

    // __EXTRA_CONTENT_BEGIN__
    Object.assign(SOURCES, {
  "bc-arm-cortexa-embedded": {
    "title": {
      "zh": "Arm Cortex-A 系列程序员指南：嵌入式系统",
      "en": "Arm Cortex-A Series Programmer's Guide: Embedded systems"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/documentation/den0013/0400/Introduction/Embedded-systems",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方文档，对比嵌入式系统与通用计算机的典型特征；用于嵌入式定义与二者差异。",
      "en": "Official Arm documentation contrasting embedded systems with general-purpose computers; used for the definition and differences."
    }
  },
  "bc-britannica-embedded": {
    "title": {
      "zh": "嵌入式处理器（Embedded processor）",
      "en": "Embedded processor"
    },
    "publisher": {
      "zh": "Encyclopaedia Britannica",
      "en": "Encyclopaedia Britannica"
    },
    "url": "https://www.britannica.com/technology/embedded-processor",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "百科全书条目，属权威二手资料，补充嵌入式处理器控制机电功能、通常成本较低的定位。",
      "en": "Encyclopedia entry, authoritative secondary material, supporting the view of embedded processors as low-cost controllers of electrical and mechanical functions."
    }
  },
  "bc-st-stm32f103": {
    "title": {
      "zh": "STM32F103CB 产品页：Arm Cortex-M3 微控制器",
      "en": "STM32F103CB product page: Arm Cortex-M3 microcontroller"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/en/microcontrollers-microprocessors/stm32f103cb.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方产品页，给出该型号的 Cortex-M3 内核、72 MHz 主频、最高 128 KB Flash、20 KB SRAM 以及 USB、CAN 等外设；仅代表该型号。",
      "en": "ST official product page giving this part's Cortex-M3 core, 72 MHz clock, up to 128 KB Flash, 20 KB SRAM and peripherals such as USB and CAN; specific to this part."
    }
  },
  "bc-arm-cortexm-table": {
    "title": {
      "zh": "Arm Cortex-M 处理器对比表",
      "en": "Arm Cortex-M Processor Comparison Table"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/-/media/Arm%20Developer%20Community/PDF/Cortex-A%20R%20M%20datasheets/Arm%20Cortex-M%20Comparison%20Table_v3.pdf?revision=a2b3e330-d417-49cc-8037-7f034a19197e&la=en&hash=BF9752AB2044B1FDB7EAEF957A1D92F2943FA265",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方 PDF 对比表，列出 Cortex-M 各型号定位与 DSP、浮点等特性；用于家族定位与型号差异。",
      "en": "Official Arm comparison PDF listing Cortex-M models and features such as DSP and floating point; used for family positioning and model differences."
    }
  },
  "bc-freertos-rtos": {
    "title": {
      "zh": "RTOS 基础知识",
      "en": "RTOS Fundamentals"
    },
    "publisher": {
      "zh": "FreeRTOS 项目（Amazon Web Services）",
      "en": "FreeRTOS project (Amazon Web Services)"
    },
    "url": "https://www.freertos.org/Documentation/01-FreeRTOS-quick-start/01-Beginners-guide/01-RTOS-fundamentals",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方 RTOS 基础知识文档，介绍实时系统的截止时间、实时调度与 RTOS 的适用场景。",
      "en": "Official FreeRTOS fundamentals documentation covering real-time deadlines, real-time scheduling and when an RTOS is useful."
    }
  },
  "bc-freertos-tick": {
    "title": {
      "zh": "滴答分辨率（Tick Resolution）",
      "en": "Tick Resolution"
    },
    "publisher": {
      "zh": "FreeRTOS 项目（Amazon Web Services）",
      "en": "FreeRTOS project (Amazon Web Services)"
    },
    "url": "https://www.freertos.org/Documentation/02-Kernel/05-RTOS-implementation-tutorial/02-Building-blocks/11-Tick-Resolution",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档，说明 RTOS 时间以周期性 tick 中断为基础、延时与超时以 tick 计数。",
      "en": "Official FreeRTOS documentation explaining that RTOS time is based on a periodic tick interrupt and that delays and timeouts are counted in ticks."
    }
  },
  "bc-aws-freertos-scheduler": {
    "title": {
      "zh": "FreeRTOS 内核调度器",
      "en": "The FreeRTOS kernel scheduler"
    },
    "publisher": {
      "zh": "Amazon Web Services（FreeRTOS 文档）",
      "en": "Amazon Web Services (FreeRTOS documentation)"
    },
    "url": "https://docs.amazonaws.cn/en_us/freertos/latest/userguide/freertos-kernel-scheduler.md",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AWS 文档站的 FreeRTOS 内核调度章节，说明严格优先级调度及其确定性；与 FreeRTOS 官方文档同源，不构成独立第二来源。",
      "en": "FreeRTOS kernel-scheduler chapter hosted by AWS, explaining strict-priority scheduling and determinism; same project as the FreeRTOS docs, so not an independent second source."
    }
  },
  "bc-ms-learn-realtime": {
    "title": {
      "zh": "软实时（Soft Real-Time）",
      "en": "Soft Real-Time"
    },
    "publisher": {
      "zh": "Microsoft Learn",
      "en": "Microsoft Learn"
    },
    "url": "https://learn.microsoft.com/en-us/windows/iot/iot-enterprise/soft-real-time/soft-real-time",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microsoft Learn 官方文档，给出硬实时、软实时与抖动的定义；非嵌入式芯片厂商资料。",
      "en": "Official Microsoft Learn documentation defining hard real-time, soft real-time and jitter; not an embedded-chip vendor source."
    }
  },
  "bc-arm-irq-latency": {
    "title": {
      "zh": "Arm 社区技术博客：中断延迟入门指南与 Cortex-M 的中断延迟",
      "en": "A Beginner's Guide on Interrupt Latency - and Interrupt Latency of the Arm Cortex-M processors"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/community/arm-community-blogs/b/architectures-and-processors-blog/posts/beginner-guide-on-interrupt-latency-and-interrupt-latency-of-the-arm-cortex-m-processors",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方社区技术博客（技术文章，B 级），解释中断延迟定义、Cortex-M NVIC 中断数量及 24 位 SysTick。",
      "en": "Technical blog on Arm's official community (expert article, kind B) explaining interrupt-latency definitions, Cortex-M NVIC interrupt counts and the 24-bit SysTick."
    }
  },
  "bc-arm-cortexm4-trm": {
    "title": {
      "zh": "Arm Cortex-M4 处理器技术参考手册：NVIC 功能说明",
      "en": "Arm Cortex-M4 Processor Technical Reference Manual: NVIC functional description"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/documentation/100166/0001/Nested-Vectored-Interrupt-Controller/NVIC-functional-description?lang=en",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方技术参考手册 r0p1，说明 NVIC 最多 240 个中断、最多 256 级优先级、可动态改优先级及睡眠唤醒控制器。",
      "en": "Official Arm technical reference manual r0p1 describing the NVIC as supporting up to 240 interrupts, up to 256 priority levels, dynamic reprioritisation and a wake-up controller for sleep."
    }
  },
  "bc-arm-cortexm4-ds": {
    "title": {
      "zh": "Arm Cortex-M4 处理器数据手册",
      "en": "Arm Cortex-M4 Processor Datasheet"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/-/media/Arm%20Developer%20Community/PDF/Processor%20Datasheets/Arm%20Cortex-M4%20Processor%20Datasheet.pdf?hash=854DC03108CBAE964E37A15A715418F1AB04E293&la=en&revision=904a9fc1-9c66-4816-80bf-ff8c76420e5a",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方数据手册，列出 1–240 个中断、8–256 级优先级、NMI 与 SysTick 等可配置特性。",
      "en": "Official Arm datasheet listing configurable features such as 1–240 interrupts, 8–256 priority levels, NMI and SysTick."
    }
  },
  "bc-riscv-about": {
    "title": {
      "zh": "关于 RISC-V",
      "en": "About RISC-V"
    },
    "publisher": {
      "zh": "RISC-V International",
      "en": "RISC-V International"
    },
    "url": "https://riscv.org/about/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "RISC-V International 官方页面，说明 RISC-V 是开放标准 ISA，经其批准的 ISA 与扩展免版税、开放。",
      "en": "Official RISC-V International page stating that RISC-V is an open standard ISA and that its ratified ISA and extensions are royalty-free and open."
    }
  },
  "bc-riscv-isa-intro": {
    "title": {
      "zh": "RISC-V 指令集手册第一卷：非特权架构导言",
      "en": "RISC-V Instruction Set Manual Volume I: Unprivileged Architecture - Introduction"
    },
    "publisher": {
      "zh": "RISC-V International",
      "en": "RISC-V International"
    },
    "url": "https://docs.riscv.org/reference/isa/v20250508/unpriv/intro.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "RISC-V 官方规范导言（20250508 版），说明基础整数 ISA 类似早期 RISC 处理器、无分支延迟槽、可选变长指令编码。",
      "en": "Introduction to the official RISC-V specification (20250508 edition) explaining that base integer ISAs resemble early RISC processors, have no branch delay slots and allow optional variable-length instruction encodings."
    }
  },
  "bc-microchip-avr32db": {
    "title": {
      "zh": "AVR32DB28/32/48 数据手册（DS40002301）",
      "en": "AVR32DB28/32/48 Data Sheet (DS40002301)"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://ww1.microchip.com/downloads/aemDocuments/documents/MCU08/ProductDocuments/DataSheets/AVR32DB28-32-48-DataSheet-DS40002301.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 官方数据手册，给出 32 KB Flash、4 KB SRAM、512 B EEPROM 及 Flash 1000 次、EEPROM 100,000 次擦写寿命；仅代表该系列。",
      "en": "Official Microchip datasheet giving 32 KB Flash, 4 KB SRAM, 512 bytes EEPROM and endurance of 1,000 cycles for Flash and 100,000 for EEPROM; specific to this family."
    }
  },
  "bc-microchip-24aa256": {
    "title": {
      "zh": "24AA256：256 Kbit I2C 串行 EEPROM",
      "en": "24AA256: 256 Kbit I2C Serial EEPROM"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://www.microchip.com/en-us/product/24AA256",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 官方产品页，列出 256 Kbit（32K×8）容量、100 万次擦写寿命与 200 年数据保持期。",
      "en": "Official Microchip product page listing 256 Kbit (32K x 8) capacity, 1,000,000 erase/write cycles and 200-year data retention."
    }
  },
  "bc-st-an4894": {
    "title": {
      "zh": "AN4894：如何在 STM32 MCU 上使用 EEPROM 模拟",
      "en": "AN4894: How to use EEPROM emulation on STM32 MCUs"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/dm00311483-eeprom-emulation-techniques-and-software-for-stm32-microcontrollers-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记，说明用片内 Flash 与 X-CUBE-EEPROM 软件替代独立 EEPROM 的方案。",
      "en": "Official ST application note describing X-CUBE-EEPROM, a software solution that emulates a standalone EEPROM in on-chip Flash."
    }
  },
  "bc-st-an4760": {
    "title": {
      "zh": "AN4760：STM32 微控制器与微处理器上的 Quad-SPI 接口",
      "en": "AN4760: Quad-SPI interface on STM32 microcontrollers and microprocessors"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://static.stmcu.com.cn/upload/pdf_html/eb1902d327954f6dcce0ff7addf1a1ff.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记（Rev 4，2021-12），说明 QSPI 接口连接外部 Quad-SPI 存储器；此处为 ST 中国文档镜像。",
      "en": "Official ST application note (Rev 4, December 2021) on connecting external Quad-SPI memories; link is ST China's document mirror."
    }
  },
  "bc-winbond-w25q128jv": {
    "title": {
      "zh": "W25Q128JV 文档与数据手册条目",
      "en": "W25Q128JV documentation and datasheet listing"
    },
    "publisher": {
      "zh": "Winbond Electronics",
      "en": "Winbond Electronics"
    },
    "url": "https://www.winbond.com/hq/support/documentation/?__locale=en&category=%2F.categories%2Fresources%2Fdatasheet%2F&family=%2Fproduct%2Fcode-storage-flash%2Fserial-nor-flash%2Findex.html&pno=W25Q128JV",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Winbond 官方文档检索页，确认 W25Q128JV 属串行 NOR Flash 且数据手册公开；本文未采用其具体擦写参数。",
      "en": "Official Winbond documentation listing confirming that W25Q128JV is a serial NOR Flash with a public datasheet; its specific endurance figures are not used here."
    }
  },
  "bc-st-an2586": {
    "title": {
      "zh": "AN2586：STM32F10xxx 硬件开发入门",
      "en": "AN2586: Getting started with STM32F10xxx hardware development"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/an2586-stm32f10xxx-hardware-development-getting-started-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记，涵盖最小硬件资源、电源、时钟、复位、启动模式与调试管理，并给出参考原理图。",
      "en": "Official ST application note covering minimum hardware resources, power, clock, reset, boot mode and debug management, with reference schematics."
    }
  },
  "bc-st-an4488": {
    "title": {
      "zh": "AN4488：STM32F4xxxx 微控制器硬件开发入门",
      "en": "AN4488: Getting started with STM32F4xxxx MCU hardware development"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/an4488-getting-started-with-stm32f4xxxx-mcu-hardware-development-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记，给出电源去耦、时钟器件摆放与 PCB 布局建议（如每对 VDD/VSS 配 100 nF 与 4.7–10 µF 电容、多层板专用电源/地层）。",
      "en": "Official ST application note giving decoupling, clock-component placement and PCB layout guidance, such as 100 nF plus 4.7–10 µF per VDD/VSS pair and dedicated supply and ground layers on multilayer boards."
    }
  },
  "bc-st-rm0008": {
    "title": {
      "zh": "RM0008：STM32F101xx 至 STM32F107xx 高级 Arm 32 位 MCU 参考手册",
      "en": "RM0008: STM32F101xx to STM32F107xx advanced Arm-based 32-bit MCU reference manual"
    },
    "publisher": {
      "zh": "STMicroelectronics",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/reference_manual/rm0008-stm32f101xx-stm32f102xx-stm32f103xx-stm32f105xx-and-stm32f107xx-advanced-armbased-32bit-mcus-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方参考手册，覆盖 GPIO、EXTI、定时器、DMA、ADC/DAC、RCC 与低功耗等章节；不同 STM32F1 型号的资源有裁剪。",
      "en": "Official ST reference manual covering GPIO, EXTI, timers, DMA, ADC/DAC, clock control and low-power modes; resources vary across STM32F1 parts."
    }
  },
  "bc-ti-msp430-ug": {
    "title": {
      "zh": "MSP430x5xx 与 MSP430x6xx 系列用户指南（SLAU208）",
      "en": "MSP430x5xx and MSP430x6xx Family User's Guide (SLAU208)"
    },
    "publisher": {
      "zh": "Texas Instruments",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/lit/pdf/slau208",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方用户指南，包含时钟系统与 LPM0–LPM4 等低功耗模式；具体型号可能有所不同。",
      "en": "Official TI user's guide covering the clock system and low-power modes such as LPM0–LPM4; details may vary by device."
    }
  },
  "bc-ti-msp430-product": {
    "title": {
      "zh": "MSP430F423A 产品页",
      "en": "MSP430F423A product page"
    },
    "publisher": {
      "zh": "Texas Instruments",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/product/MSP430F423A",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方产品页，描述 MSP430 为 16 位超低功耗微控制器、具有五种省电模式并面向便携测量应用。",
      "en": "Official TI product page describing MSP430 as a 16-bit ultra-low-power microcontroller family with five power-saving modes for portable measurement applications."
    }
  },
  "bc-ti-tm4c123": {
    "title": {
      "zh": "TM4C123GH6PM 产品页",
      "en": "TM4C123GH6PM product page"
    },
    "publisher": {
      "zh": "Texas Instruments",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/product/TM4C123GH6PM",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方产品页，列出 32 通道 µDMA、两个 12 位 SAR ADC、可编程 GPIO 中断等，用于交叉确认同类 MCU 的模块集成。",
      "en": "Official TI product page listing a 32-channel uDMA controller, two 12-bit SAR ADCs and programmable GPIO interrupts; used to cross-check peripheral integration on a comparable MCU."
    }
  },
  "bc-ti-slva079": {
    "title": {
      "zh": "理解 LDO 稳压器的术语与定义（SLVA079）",
      "en": "Understanding the Terms and Definitions of LDO Voltage Regulators (SLVA079)"
    },
    "publisher": {
      "zh": "Texas Instruments",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/lit/an/slva079/slva079.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方应用报告，解释 LDO 与压差（dropout）等术语。",
      "en": "Official TI application report explaining LDO regulators and terms such as dropout voltage."
    }
  },
  "bc-ti-snva558": {
    "title": {
      "zh": "线性与开关稳压器基础（SNVA558）",
      "en": "Linear and Switching Voltage Regulator Fundamentals (SNVA558)"
    },
    "publisher": {
      "zh": "Texas Instruments（National Semiconductor）",
      "en": "Texas Instruments (National Semiconductor)"
    },
    "url": "https://www.ti.com/lit/an/snva558/snva558.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方应用报告，比较线性稳压器与开关稳压器的原理、效率与适用场景。",
      "en": "Official TI application report comparing the principles, efficiency and use cases of linear and switching regulators."
    }
  },
  "bc-adi-mt021": {
    "title": {
      "zh": "MT-021：ADC 架构 I——逐次逼近型 ADC",
      "en": "MT-021: ADC Architectures I - The Successive Approximation ADC"
    },
    "publisher": {
      "zh": "Analog Devices",
      "en": "Analog Devices"
    },
    "url": "https://www.analog.com/media/en/training-seminars/tutorials/MT-021.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ADI 官方技术教程，说明 SAR ADC 的采样保持与逐次逼近原理；PDF 内容依据检索摘要核对。",
      "en": "Official Analog Devices tutorial explaining sample-and-hold and successive approximation in SAR ADCs; PDF content was checked against search-result excerpts."
    }
  },
  "bc-microchip-adc": {
    "title": {
      "zh": "8 位 PIC 的模数转换器（ADC）",
      "en": "8-bit PIC Analog-to-Digital Converter"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://developerhelp.microchip.com/xwiki/bin/view/products/mcu-mpu/8bit-pic/peripherals/adc",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 官方开发者帮助文档，说明多路选择、采样保持、逐次逼近与结果寄存器。",
      "en": "Official Microchip developer-help documentation describing input multiplexing, sample-and-hold, successive approximation and the result registers."
    }
  },
  "bc-sparkfun-pcb": {
    "title": {
      "zh": "PCB 基础",
      "en": "PCB Basics"
    },
    "publisher": {
      "zh": "SparkFun Learn",
      "en": "SparkFun Learn"
    },
    "url": "https://learn.sparkfun.com/tutorials/pcb-basics",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "面向初学者的教学教程，解释走线、过孔、铜平面等 PCB 基本术语；属 B 级教学资料。",
      "en": "Beginner-oriented educational tutorial explaining PCB terms such as traces, vias and copper planes; kind B teaching material."
    }
  },
  "bc-ieee-1149": {
    "title": {
      "zh": "IEEE Std. 1149.1：测试访问端口与边界扫描架构",
      "en": "IEEE Std. 1149.1: Standard Test Access Port and Boundary-Scan Architecture"
    },
    "publisher": {
      "zh": "IEEE",
      "en": "IEEE"
    },
    "url": "https://grouper.ieee.org/groups/1149/1/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE 1149.1 工作组官方页面，说明测试访问端口与边界扫描寄存器用于已装配电路板的互连与芯片测试。",
      "en": "Official IEEE 1149.1 working-group page explaining that the test access port and boundary-scan register support testing assembled board interconnections and chips."
    }
  },
  "bc-nyu-pcb": {
    "title": {
      "zh": "电子设备原型制作课程：PCB 设计入门",
      "en": "Prototyping Electronic Devices - Class 2: PCB Design I"
    },
    "publisher": {
      "zh": "纽约大学 ITP",
      "en": "New York University (ITP)"
    },
    "url": "https://itp.nyu.edu/classes/prototypingelectronicdevices/wp-content/uploads/sites/105/2020/09/Class-2-PCB-Design-I.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "NYU 课程讲义，说明原理图中同一网络可用导线或网络标签连接、PCB 用走线连接同一网络；属 B 级教学资料。",
      "en": "NYU course handout explaining that objects on the same schematic net can be wired or joined by a net label, and that a PCB connects that net with traces; kind B teaching material."
    }
  },
  "mod-wifi-macphy": {
    "title": {
      "zh": "Wi-Fi（MAC/PHY）技术概览",
      "en": "Wi-Fi (MAC/PHY) technologies"
    },
    "publisher": {
      "zh": "Wi-Fi 联盟",
      "en": "Wi-Fi Alliance"
    },
    "url": "https://www.wi-fi.org/wi-fi-macphy",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Wi-Fi 联盟官方 MAC/PHY 认证项目概览。页面以导航为主，核心表述另以搜索摘要中的官方 Wi-Fi CERTIFIED 6 说明核对。",
      "en": "Official Wi-Fi Alliance overview of MAC/PHY certification programmes. The page is navigation-heavy; key wording was also checked against the official Wi-Fi CERTIFIED 6 description in search excerpts."
    }
  },
  "mod-ieee80211": {
    "title": {
      "zh": "IEEE 802.11 无线局域网工作组",
      "en": "IEEE 802.11, The Working Group Setting the Standards for Wireless LANs"
    },
    "publisher": {
      "zh": "IEEE 802.11 工作组",
      "en": "IEEE 802.11 Working Group"
    },
    "url": "https://www.ieee802.org/11/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE 802.11 工作组官网，确认该工作组负责无线局域网标准；页面本身不列产品特性。",
      "en": "Official IEEE 802.11 Working Group site confirming that the group sets Wireless LAN standards; the page does not list product features."
    }
  },
  "mod-bluetooth-overview": {
    "title": {
      "zh": "蓝牙技术概述",
      "en": "Bluetooth Technology Overview"
    },
    "publisher": {
      "zh": "蓝牙技术联盟（Bluetooth SIG）",
      "en": "Bluetooth SIG"
    },
    "url": "https://www.bluetooth.com/learn-about-bluetooth/tech-overview/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "蓝牙技术联盟官方概览。抓取时正文被截断；经典蓝牙 BR/EDR 使用 2.4 GHz ISM 频段、79 个信道并常用于点对点音频等表述据官方页面的搜索摘要核对。",
      "en": "Official Bluetooth SIG overview. The fetched text was truncated; details such as Classic BR/EDR using the 2.4 GHz ISM band with 79 channels and serving point-to-point audio were checked via the official page's search excerpt."
    }
  },
  "mod-bluetooth-le-primer": {
    "title": {
      "zh": "低功耗蓝牙入门",
      "en": "The Bluetooth Low Energy Primer"
    },
    "publisher": {
      "zh": "蓝牙技术联盟（Bluetooth SIG）",
      "en": "Bluetooth SIG"
    },
    "url": "https://www.bluetooth.com/bluetooth-le-primer/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "蓝牙技术联盟官方低功耗蓝牙入门材料。页面为文档引导页，正文抓取被截断；LE 自 Core 4.0 引入、面向纽扣电池长期运行等表述据官方页面搜索摘要核对。",
      "en": "Official Bluetooth SIG primer for Bluetooth LE. The page is a document landing page with truncated text; LE's introduction in Core 4.0 and its coin-cell, long-life design goals were checked via official-page search excerpts."
    }
  },
  "mod-zigbee-csa": {
    "title": {
      "zh": "Zigbee 标准：全栈无线物联网方案",
      "en": "Zigbee Standard: Full-Stack Wireless IoT Solution"
    },
    "publisher": {
      "zh": "连接标准联盟（CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/all-solutions/zigbee/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CSA 官方 Zigbee 技术页。导航内容多，正文抓取有限；低功耗、自组织自愈 Mesh、可扩展至数千节点等表述据官方页面搜索摘要核对。",
      "en": "Official CSA Zigbee technology page. The page is navigation-heavy and only partly fetched; low power, self-organizing and self-healing mesh and scalability to thousands of nodes were checked via the official page's search excerpt."
    }
  },
  "mod-zigbee-faq": {
    "title": {
      "zh": "Zigbee 常见问题",
      "en": "Zigbee FAQs"
    },
    "publisher": {
      "zh": "连接标准联盟（CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/all-solutions/zigbee/zigbee-faq/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CSA 官方 Zigbee FAQ，已直接抓取。确认其基于 IEEE 802.15.4 射频、具有自愈 Mesh 与统一数据模型，并说明与 Matter 可通过桥接共存；其中营销性数字未采用。",
      "en": "Official CSA Zigbee FAQ, fetched directly. It confirms the IEEE 802.15.4 radio basis, self-healing mesh and unified data model, and explains coexistence with Matter through bridges; marketing figures were not used."
    }
  },
  "mod-thread-group": {
    "title": {
      "zh": "什么是 Thread？",
      "en": "What is Thread?"
    },
    "publisher": {
      "zh": "Thread 联盟",
      "en": "Thread Group"
    },
    "url": "https://www.threadgroup.org/technologies/thread",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Thread 联盟官方技术页，已直接抓取。说明 Thread 基于 IEEE 802.15.4 MAC/PHY、采用开放 IPv6 协议，提供设备到设备及设备到云连接和网络层安全。",
      "en": "Official Thread Group technology page, fetched directly. It states that Thread uses the IEEE 802.15.4 MAC/PHY, is an open IPv6-based protocol, provides device-to-device and device-to-cloud connections, and includes network-layer security."
    }
  },
  "mod-openthread-primer": {
    "title": {
      "zh": "什么是 Thread？",
      "en": "What is Thread?"
    },
    "publisher": {
      "zh": "OpenThread 项目（Google）",
      "en": "OpenThread project (Google)"
    },
    "url": "https://openthread.io/guides/thread-primer?hl=en",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "OpenThread 官方文档，已直接抓取。说明 Thread 是构建在 IEEE 802.15.4-2006 Mesh 上的 IPv6 网络协议，所有设备经过认证、所有通信加密，并可与 Zigbee 等其他 802.15 Mesh 协议区分。",
      "en": "Official OpenThread documentation, fetched directly. It describes Thread as an IPv6 networking protocol over an IEEE 802.15.4-2006 mesh, with all devices authenticated and all communications encrypted, and distinguishes it from other 802.15 mesh protocols such as Zigbee."
    }
  },
  "mod-matter-faq": {
    "title": {
      "zh": "Matter 常见问题",
      "en": "Matter FAQs"
    },
    "publisher": {
      "zh": "连接标准联盟（CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/all-solutions/matter/matter-faq/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CSA 官方 Matter FAQ。页面正文抓取被截断；Matter 使用低功耗蓝牙配网、以 Wi-Fi、Thread 或以太网承载等关键表述据同一官方页面的搜索摘要核对。",
      "en": "Official CSA Matter FAQ. Fetched text was truncated; key statements that Matter uses Bluetooth LE for setup and runs over Wi-Fi, Thread or Ethernet were checked via search excerpts of the same official page."
    }
  },
  "mod-3gpp-ciot": {
    "title": {
      "zh": "蜂窝物联网",
      "en": "The Cellular Internet of Things"
    },
    "publisher": {
      "zh": "3GPP（第三代合作伙伴计划）",
      "en": "3GPP"
    },
    "url": "https://www.3gpp.org/news-events/3gpp-news/c-iot",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "3GPP 官方技术文章，已直接抓取。由前 GERAN 主席撰写，介绍 Release 13 的 EC-GSM-IoT、LTE-M 与 NB-IoT，并给出 NB-IoT 200 kHz 系统带宽、LTE-M 更低时延与更高吞吐、支持 IP 语音等要点。",
      "en": "Official 3GPP technical article, fetched directly. Written by a former GERAN chairman, it introduces EC-GSM-IoT, LTE-M and NB-IoT in Release 13 and notes NB-IoT's 200 kHz system bandwidth and LTE-M's lower latency, higher throughput and support for IP voice."
    }
  },
  "mod-3gpp-nbiot": {
    "title": {
      "zh": "窄带物联网（NB-IoT）",
      "en": "NarrowBand IOT"
    },
    "publisher": {
      "zh": "3GPP（第三代合作伙伴计划）",
      "en": "3GPP"
    },
    "url": "https://www.3gpp.org/news-events/3gpp-news/niot",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "3GPP 官方新闻页，已直接抓取。记录 2015 年 Release 13 对 NB-IoT 的立项决定、在 LTE 带内/保护带/独立频谱的部署方式，以及改善室内覆盖、海量低吞吐、超低功耗低成本等目标。",
      "en": "Official 3GPP news page, fetched directly. It records the 2015 Release 13 decision to standardize NB-IoT, its in-band, guard-band and standalone deployment, and goals such as improved indoor coverage, massive low-throughput devices, and ultra-low power and cost."
    }
  },
  "mod-gsma-mobile-iot": {
    "title": {
      "zh": "GSMA 移动物联网计划",
      "en": "GSMA Mobile IoT Initiative"
    },
    "publisher": {
      "zh": "GSMA（全球移动通信系统协会）",
      "en": "GSMA"
    },
    "url": "https://www.gsma.com/solutions-and-impact/technologies/internet-of-things/gsma-mobile-iot-initiative/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "GSMA 官方页面，已直接抓取。确认 NB-IoT 与 LTE-M 是 3GPP 制定、在授权频谱提供的低功耗广域技术。",
      "en": "Official GSMA page, fetched directly. It confirms that NB-IoT and LTE-M are 3GPP-standard LPWA technologies delivered in licensed spectrum."
    }
  },
  "mod-semtech-lora": {
    "title": {
      "zh": "什么是 LoRa？",
      "en": "What Is LoRa?"
    },
    "publisher": {
      "zh": "Semtech",
      "en": "Semtech"
    },
    "url": "https://www.semtech.com/lora/what-is-lora",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Semtech 官方 LoRa PHY 页面，已直接抓取。说明 LoRa 是源于线性调频扩频（CSS）的扩频调制，属于物理层，并区分 LoRa 与 LoRaWAN。",
      "en": "Official Semtech LoRa PHY page, fetched directly. It describes LoRa as a spread-spectrum modulation derived from chirp spread spectrum and distinguishes the LoRa physical layer from LoRaWAN."
    }
  },
  "mod-lora-alliance-developers": {
    "title": {
      "zh": "LoRaWAN 开发者资源",
      "en": "LoRaWAN for Developers"
    },
    "publisher": {
      "zh": "LoRa 联盟",
      "en": "LoRa Alliance"
    },
    "url": "https://lora-alliance.org/lorawan-for-developers/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "LoRa 联盟官方开发者页面，已抓取。正文抓取被截断；LoRaWAN 是面向电池供电终端的低功耗广域端到端系统架构、支持低成本移动安全双向通信等表述据官方页面搜索摘要核对。",
      "en": "Official LoRa Alliance developer page, fetched. Its text was truncated; the description of LoRaWAN as a low-power wide-area end-to-end architecture for battery-operated things with low-cost, mobile, secure bidirectional communication was checked via the official page's search excerpt."
    }
  },
  "mod-lora-alliance-blog": {
    "title": {
      "zh": "什么是 LoRaWAN？",
      "en": "What is LoRaWAN?"
    },
    "publisher": {
      "zh": "LoRa 联盟",
      "en": "LoRa Alliance"
    },
    "url": "https://blog.lora-alliance.org/what-is-lorawan",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "LoRa 联盟官方博客，已完整抓取。说明 LoRaWAN 使用免许可 Sub-GHz ISM 频段，可建设公网、专网或社区网络，面向小数据包大规模物联网，不适合大数据量或毫秒级实时通信。",
      "en": "Official LoRa Alliance blog, fully fetched. It states that LoRaWAN uses unlicensed sub-GHz ISM bands, allows public, private and community networks, targets massive IoT with small packets, and is not intended for large data volumes or millisecond real-time communication."
    }
  },
  "mod-lorawan-spec-v11": {
    "title": {
      "zh": "LoRaWAN 规范 v1.1",
      "en": "LoRaWAN Specification v1.1"
    },
    "publisher": {
      "zh": "LoRa 联盟",
      "en": "LoRa Alliance"
    },
    "url": "https://resources.lora-alliance.org/document/lorawan-specification-v1-1",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "LoRa 联盟官方规范页面，已直接抓取。描述典型星型汇聚拓扑：网关在终端与网络服务器之间中继，网络服务器路由到应用服务器，并用由根密钥派生的会话密钥做对称加密。页面标注该版本不推荐用于新设计，本条仅引用其架构与安全机理。",
      "en": "Official LoRa Alliance specification page, fetched directly. It describes the typical star-of-stars topology: gateways relay between end-devices and a network server, which routes to an application server, with symmetric cryptography based on session keys derived from root keys. The page marks v1.1 as not recommended for new designs; only its architecture and security mechanism are cited here."
    }
  },
  "mod-cia-can-knowledge": {
    "title": {
      "zh": "CAN：从物理层到应用层及更上层",
      "en": "CAN: From physical layer to application layer and beyond"
    },
    "publisher": {
      "zh": "CAN in Automation（CiA）",
      "en": "CAN in Automation (CiA)"
    },
    "url": "https://www.can-cia.org/can-knowledge/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CiA 官方 CAN 知识总览，已直接抓取。确认 CAN CC、CAN FD、CAN XL 三代协议，底层由 ISO 11898 系列规定，高层协议包括 CANopen CC（CiA 301）与 CANopen FD（CiA 1301）。",
      "en": "Official CiA CAN knowledge overview, fetched directly. It identifies the three protocol generations CAN CC, CAN FD and CAN XL, the ISO 11898 lower layers, and higher-layer protocols including CANopen CC (CiA 301) and CANopen FD (CiA 1301)."
    }
  },
  "mod-cia-can-cc": {
    "title": {
      "zh": "CAN CC：经典控制器局域网",
      "en": "CAN CC: Controller Area Network classic"
    },
    "publisher": {
      "zh": "CAN in Automation（CiA）",
      "en": "CAN in Automation (CiA)"
    },
    "url": "https://www.can-cia.org/can-knowledge/can-cc",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CiA 官方 CAN CC 知识页，已直接抓取。说明多点广播、11/29 位标识符、标识符数值越小优先级越高、逐位仲裁、0 至 8 字节数据字段、五类错误检测、自动重传与故障隔离。",
      "en": "Official CiA CAN CC page, fetched directly. It covers multi-drop broadcast, 11/29-bit identifiers, lower identifier value meaning higher priority, bit-wise arbitration, 0 to 8 data bytes, five error detection mechanisms, automatic retransmission and fault confinement."
    }
  },
  "mod-cia-can-fd": {
    "title": {
      "zh": "CAN FD：灵活数据速率的核心理念",
      "en": "CAN FD (flexible data rate) - The basic idea"
    },
    "publisher": {
      "zh": "CAN in Automation（CiA）",
      "en": "CAN in Automation (CiA)"
    },
    "url": "https://www.can-cia.org/can-knowledge/can-fd-the-basic-idea",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CiA 官方 CAN FD 知识页，已直接抓取。说明仲裁阶段最高 1 Mbit/s、数据阶段可按 BRS 位切换速率、数据字段最多 64 字节、CRC 与固定填充位增强、收发器对数据阶段速率的限制。",
      "en": "Official CiA CAN FD page, fetched directly. It explains the up-to-1-Mbit/s arbitration phase, optional data-phase bit-rate switch via BRS, payload up to 64 bytes, CRC and fixed-stuff-bit improvements, and transceiver limits on data-phase rate."
    }
  },
  "mod-cia-canopen": {
    "title": {
      "zh": "CANopen CC：标准化嵌入式网络",
      "en": "CANopen CC - The standardized embedded network"
    },
    "publisher": {
      "zh": "CAN in Automation（CiA）",
      "en": "CAN in Automation (CiA)"
    },
    "url": "https://www.can-cia.org/can-knowledge/canopen",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CiA 官方 CANopen 知识页，已直接抓取。说明 CANopen 是基于 CAN 的高层协议与行规，经典版基于 CAN CC、CANopen FD 基于 CAN FD，并以对象字典和 PDO、SDO、NMT 等通信对象提供标准化设备接口。",
      "en": "Official CiA CANopen page, fetched directly. It describes CANopen as CAN-based higher-layer protocols and profiles, CANopen CC based on CAN CC and CANopen FD on CAN FD, with an object dictionary and communication objects such as PDO, SDO and NMT."
    }
  },
  "mod-modbus-intro": {
    "title": {
      "zh": "Modbus 简介",
      "en": "Introduction to Modbus"
    },
    "publisher": {
      "zh": "Modbus 组织",
      "en": "Modbus Organization"
    },
    "url": "https://www.modbus.org/introduction-to-modbus",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Modbus 组织官方入门页。正文抓取被截断；串行链路存在 ASCII 与 RTU 两种编码、Modbus TCP 把数据帧封入 TCP/IP 等关键表述据官方页面的搜索摘要核对。",
      "en": "Official Modbus Organization introduction. Fetched text was truncated; key statements that the serial line has ASCII and RTU formats and that Modbus TCP encapsulates data frames in TCP/IP were checked via the official page's search excerpt."
    }
  },
  "mod-modbus-specs": {
    "title": {
      "zh": "Modbus 规范与实现指南",
      "en": "Specifications and Implementation Guides"
    },
    "publisher": {
      "zh": "Modbus 组织",
      "en": "Modbus Organization"
    },
    "url": "https://www.modbus.org/modbus-specifications",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Modbus 组织官方规范索引，已抓取。列出 Modbus 应用协议 V1.1b3（定义事务中的功能码）、串行链路规范与 Modbus TCP/IP 入口；官方 PDF 直链抓取返回 404，未逐条核对规范正文。",
      "en": "Official Modbus Organization specification index, fetched. It lists Modbus Application Protocol V1.1b3 (function codes within Modbus transactions), the serial-line specification and the Modbus TCP/IP entry. A direct official PDF link returned 404, so the specification body was not checked line by line."
    }
  },
  "mod-odva-ethernetip": {
    "title": {
      "zh": "EtherNet/IP",
      "en": "EtherNet/IP"
    },
    "publisher": {
      "zh": "ODVA",
      "en": "ODVA"
    },
    "url": "https://www.odva.org/technology-standards/key-technologies/ethernet-ip/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ODVA 官方 EtherNet/IP 页面，已抓取。确认其使用标准未修改以太网基础设施；在 CIP 之上实现应用层协议等表述由 ODVA 开发者指南的搜索摘要补核。",
      "en": "Official ODVA EtherNet/IP page, fetched. It confirms the use of standard, unmodified Ethernet infrastructure; implementation of CIP at the upper layers was additionally checked via the ODVA developer's guide search excerpt."
    }
  },
  "mod-pi-profinet": {
    "title": {
      "zh": "PROFINET 技术说明",
      "en": "PROFINET Technology Description"
    },
    "publisher": {
      "zh": "PROFIBUS & PROFINET International（PI）",
      "en": "PROFIBUS & PROFINET International (PI)"
    },
    "url": "https://www.profinet.com/profinet-explained/technology-description",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "PI 官方技术说明页，已直接抓取。说明 PROFINET 基于标准以太网，提供标准 TCP/IP、绕过 TCP/IP 的实时通道 RT 和面向运动控制的等时实时通道 IRT；多种工业以太网可共存但不等同于可互操作。",
      "en": "Official PI technology page, fetched directly. It explains that PROFINET is built on standard Ethernet and offers standard TCP/IP, a real-time channel (RT) bypassing TCP/IP, and an isochronous real-time channel (IRT) for motion control; coexistence of industrial Ethernets does not imply interoperability."
    }
  },
  "mod-etg-ethercat": {
    "title": {
      "zh": "EtherCAT：以太网现场总线",
      "en": "EtherCAT - the Ethernet Fieldbus"
    },
    "publisher": {
      "zh": "EtherCAT 技术协会（ETG）",
      "en": "EtherCAT Technology Group (ETG)"
    },
    "url": "https://www.ethercat.org/en/technology.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ETG 官方技术页，已直接抓取。说明 EtherCAT 将数据嵌入标准以太网帧，从站控制器在帧经过时以硬件读写数据，面向短周期、低抖动的实时控制，并被 IEC 61158 收录。",
      "en": "Official ETG technology page, fetched directly. It explains that EtherCAT embeds data in standard Ethernet frames, that subdevice controllers read and insert data in hardware on the fly, that it targets short cycles and low jitter, and that it is standardized in IEC 61158."
    }
  },
  "mod-gps-gov": {
    "title": {
      "zh": "全球定位系统（GPS）",
      "en": "GPS"
    },
    "publisher": {
      "zh": "GPS.gov（美国国家天基定位、导航与授时协调办公室）",
      "en": "GPS.gov (U.S. National Coordination Office for Space-Based PNT)"
    },
    "url": "https://www.gps.gov/gps",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "美国政府官方 GPS 页面，已直接抓取。说明 GPS 提供定位、导航与授时服务，由空间段、控制段和用户段组成，空间段名义上有 24 颗工作卫星，单向播发卫星位置与时间，接收机据此计算三维位置与时间。",
      "en": "Official U.S. government GPS page, fetched directly. It states that GPS provides positioning, navigation and timing, comprises space, control and user segments, has a nominal constellation of 24 operating satellites broadcasting one-way satellite position and time, and lets receivers calculate three-dimensional position and time."
    }
  },
  "mod-euspa-gnss": {
    "title": {
      "zh": "什么是 GNSS？",
      "en": "What is GNSS"
    },
    "publisher": {
      "zh": "欧盟空间计划局（EUSPA）",
      "en": "EUSPA - EU Agency for the Space Programme"
    },
    "url": "https://www.euspa.europa.eu/eu-space-programme/galileo/what-gnss",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "EUSPA 官方 GNSS 说明页，已直接抓取。列出 Galileo、GPS、GLONASS、BeiDou，说明卫星播发测距与时间信号，并以精度、完整性、连续性、可用性评估性能，可用 SBAS 增强。",
      "en": "Official EUSPA GNSS explainer, fetched directly. It lists Galileo, GPS, GLONASS and BeiDou, explains that satellites broadcast ranging and timing data, and defines accuracy, integrity, continuity and availability as performance criteria, which SBAS can improve."
    }
  },
  "mod-rfc5905": {
    "title": {
      "zh": "RFC 5905：网络时间协议第 4 版——协议与算法规范",
      "en": "RFC 5905: Network Time Protocol Version 4 - Protocol and Algorithms Specification"
    },
    "publisher": {
      "zh": "互联网工程任务组（IETF）",
      "en": "Internet Engineering Task Force (IETF)"
    },
    "url": "https://www.rfc-editor.org/rfc/rfc5905.txt",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IETF 标准跟踪 RFC，已直接抓取。定义 NTPv4，说明主服务器可溯源到 GPS/Galileo 等 UTC 基准，并给出四时间戳偏差与往返时延计算及典型精度范围；典型精度表述依赖网络与实现。",
      "en": "IETF Standards Track RFC, fetched directly. It defines NTPv4, notes that primary servers may be traceable to UTC via GPS, Galileo and similar references, and gives the four-timestamp offset and round-trip-delay calculation plus typical accuracy ranges, which depend on network and implementation."
    }
  },
  "mod-ieee1588": {
    "title": {
      "zh": "IEEE 1588-2019：网络化测量与控制系统的精密时钟同步协议标准",
      "en": "IEEE 1588-2019: Standard for a Precision Clock Synchronization Protocol for Networked Measurement and Control Systems"
    },
    "publisher": {
      "zh": "IEEE 标准协会（IEEE SA）",
      "en": "IEEE Standards Association (IEEE SA)"
    },
    "url": "https://standards.ieee.org/ieee/1588/6825/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE SA 官方标准页，已直接抓取。说明 PTP 面向分组网络中的时钟同步，支持异构时钟、默认配置文件、亚微秒级精度与精心设计网络中的亚纳秒级时间传递，主时钟可溯源到外部时间源。",
      "en": "Official IEEE SA standards page, fetched directly. It states that PTP synchronizes clocks in packet-based networks, supports heterogeneous clocks, default profiles, sub-microsecond accuracy and sub-nanosecond time transfer in properly designed networks, and allows a grandmaster traceable to an external time source."
    }
  },
  "mod-nist-sp800-193": {
    "title": {
      "zh": "NIST SP 800-193：平台固件韧性指南",
      "en": "NIST SP 800-193: Platform Firmware Resiliency Guidelines"
    },
    "publisher": {
      "zh": "美国国家标准与技术研究院（NIST）",
      "en": "National Institute of Standards and Technology (NIST)"
    },
    "url": "https://csrc.nist.gov/pubs/sp/800/193/final",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "NIST 官方出版物页面，已直接抓取。摘要将平台固件韧性归纳为保护平台免受未授权修改、检测发生的未授权修改并快速安全恢复，面向 OEM 与组件供应商。",
      "en": "Official NIST publication page, fetched directly. The abstract frames platform firmware resiliency as protecting the platform against unauthorized changes, detecting unauthorized changes that occur, and recovering rapidly and securely, for OEMs and component suppliers."
    }
  },
  "mod-rfc9019": {
    "title": {
      "zh": "RFC 9019：物联网固件更新架构",
      "en": "RFC 9019: A Firmware Update Architecture for Internet of Things"
    },
    "publisher": {
      "zh": "互联网工程任务组（IETF）",
      "en": "Internet Engineering Task Force (IETF)"
    },
    "url": "https://www.rfc-editor.org/rfc/rfc9019.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IETF 信息类 RFC（Informational，非标准跟踪），已直接抓取。描述物联网固件更新架构：镜像与清单的认证、完整性保护与可选机密性，清单字段、启动时固件验证，以及双镜像或恢复镜像等失败恢复策略。",
      "en": "IETF Informational RFC (not Standards Track), fetched directly. It describes an IoT firmware update architecture: authentication, integrity protection and optional confidentiality for images and manifests, manifest fields, verification at boot, and recovery strategies such as two images or a recovery image."
    }
  },
  "mod-esp-secureboot": {
    "title": {
      "zh": "Secure Boot v2（ESP32-S3）",
      "en": "Secure Boot v2 (ESP32-S3)"
    },
    "publisher": {
      "zh": "乐鑫信息科技（Espressif Systems）",
      "en": "Espressif Systems"
    },
    "url": "https://docs.espressif.com/projects/esp-idf/en/latest/esp32s3/security/secure-boot-v2.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Espressif 官方 ESP-IDF 文档，已直接抓取。说明 ESP32-S3 的 ROM 验证二级引导程序、二级引导程序验证应用，均使用 RSA-PSS 与存储在 eFuse 的公钥摘要；应用在每次启动和每次 OTA 时验证，失败时可尝试其他有效镜像。属单一厂商实现。",
      "en": "Official Espressif ESP-IDF documentation, fetched directly. It explains that on ESP32-S3 the ROM verifies the second-stage bootloader and that bootloader verifies the application using RSA-PSS and public-key digests in eFuse; the app is verified on every boot and OTA, with fallback to another valid image. This is one vendor implementation."
    }
  },
  "mod-esp-ota": {
    "title": {
      "zh": "空中升级（OTA，ESP32-S3）",
      "en": "Over The Air Updates (OTA) (ESP32-S3)"
    },
    "publisher": {
      "zh": "乐鑫信息科技（Espressif Systems）",
      "en": "Espressif Systems"
    },
    "url": "https://docs.espressif.com/projects/esp-idf/en/latest/esp32s3/api-reference/system/ota.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Espressif 官方 ESP-IDF 文档，已直接抓取。说明运行时经 Wi-Fi、蓝牙或以太网接收固件，双 OTA 分区加 otadata 分区、写空闲槽、校验后切换、未确认时回滚，以及防降级的安全版本检查。属单一厂商实现。",
      "en": "Official Espressif ESP-IDF documentation, fetched directly. It covers receiving firmware at runtime over Wi-Fi, Bluetooth or Ethernet, two OTA slots plus an otadata partition, writing the inactive slot, switching after verification, rollback when unconfirmed, and anti-rollback security-version checks. This is one vendor implementation."
    }
  },
  "sw-arm-baremetal": {
    "title": {
      "zh": "运行裸机映像（Arm Compiler for Embedded 用户指南）",
      "en": "Running bare-metal images (Arm Compiler for Embedded User Guide)"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://developer.arm.com/documentation/100748/0620/Getting-Started/Running-bare-metal-images",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方文档，搜索结果显示该页。说明 Arm Compiler for Embedded 默认生成可在无操作系统环境下运行的裸机映像，裸机启动会复制或解压已初始化数据并把 .bss 清零。该 URL 在抓取时重定向到 Arm 支持站点，正文未直接抓取。",
      "en": "Official Arm documentation seen in search results. It states that Arm Compiler for Embedded produces bare-metal images that can run without an operating system, and that bare-metal startup copies or decompresses initialized data and zeros .bss. The URL redirected to Arm's support site during fetch, so the body was not retrieved directly."
    }
  },
  "sw-cmsis-startup": {
    "title": {
      "zh": "启动文件 startup_<Device>.c（CMSIS-Core for Cortex-M）",
      "en": "Startup File startup_<Device>.c (CMSIS-Core for Cortex-M)"
    },
    "publisher": {
      "zh": "Arm（CMSIS）",
      "en": "Arm (CMSIS)"
    },
    "url": "https://arm-software.github.io/CMSIS_6/v6.0.0/Core/startup_c_pg.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm CMSIS-Core 官方文档，已直接抓取。启动文件定义向量表（初始主栈指针、Reset_Handler、异常与中断入口）和弱处理函数；Reset_Handler 调用 SystemInit 后进入 C/C++ 运行库初始化，最终调用 main。",
      "en": "Official Arm CMSIS-Core documentation, fetched directly. The startup file defines the vector table (initial MSP, Reset_Handler, exception and interrupt entries) and weak handlers; Reset_Handler calls SystemInit, then the C/C++ runtime initializes and calls main."
    }
  },
  "sw-freertos-fundamentals": {
    "title": {
      "zh": "FreeRTOS 基础知识",
      "en": "FreeRTOS Fundamentals"
    },
    "publisher": {
      "zh": "FreeRTOS",
      "en": "FreeRTOS"
    },
    "url": "https://www.freertos.org/Documentation/01-FreeRTOS-quick-start/01-Beginners-guide/01-RTOS-fundamentals",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档。直接抓取时页面脚本未渲染出正文；RTOS 体积小、确定性强、常用于需在严格时限内响应外部事件的系统等表述，依据同一官方文档的搜索摘要核对。",
      "en": "Official FreeRTOS documentation. The page is script-rendered and returned no body text on direct fetch; statements that an RTOS is small and deterministic and is used where external events need responses within strict timing limits were checked via search excerpts of the same official docs."
    }
  },
  "sw-freertos-scheduling": {
    "title": {
      "zh": "FreeRTOS 任务调度（单核、AMP 与 SMP）",
      "en": "FreeRTOS Scheduling (single-core, AMP and SMP)"
    },
    "publisher": {
      "zh": "FreeRTOS",
      "en": "FreeRTOS"
    },
    "url": "https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/01-Tasks-and-co-routines/04-Task-scheduling",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档。页面为脚本渲染，直接抓取未返回正文；默认单核策略为固定优先级抢占式调度，同优先级任务在每个 tick 中断轮转时间片，这一表述依据官方页面的搜索摘要核对。",
      "en": "Official FreeRTOS documentation. The page is script-rendered and returned no body text; the default single-core policy is fixed-priority preemptive scheduling with round-robin time slicing among equal-priority tasks at each tick interrupt, checked via the official page's search excerpt."
    }
  },
  "sw-zephyr-intro": {
    "title": {
      "zh": "Zephyr 项目介绍",
      "en": "Introduction (Zephyr Project Documentation)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/latest/introduction/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 官方文档，已直接抓取。说明 Zephyr 是面向资源受限硬件的开源 RTOS，可从微控制器扩展到多核 64 位处理器；内核提供线程、中断、同步、定时器和内存分配，并说明应用与内核经 CMake 构建为单一二进制、Kconfig 与 devicetree 的用途及 west 工具。",
      "en": "Official Zephyr documentation, fetched directly. It describes Zephyr as an open-source RTOS for resource-constrained hardware, scaling from microcontrollers to multicore 64-bit processors; the kernel provides threads, interrupts, synchronization, timers and memory allocation. It also explains the CMake-based build into a single binary, Kconfig and devicetree, and the west tool."
    }
  },
  "sw-zephyr-scheduling": {
    "title": {
      "zh": "调度（Zephyr 项目文档）",
      "en": "Scheduling (Zephyr Project Documentation)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/latest/kernel/services/scheduling/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 官方文档，已直接抓取。详述基于优先级的调度、重调度点、上下文寄存器保存、ISR 优先于线程、协作与可抢占线程、抢占式时间片和可选的最早截止期优先调度。",
      "en": "Official Zephyr documentation, fetched directly. It details priority-based scheduling, reschedule points, register context saving, ISRs taking precedence over threads, cooperative versus preemptible threads, preemptive time slicing and optional earliest-deadline-first scheduling."
    }
  },
  "sw-zephyr-fatal": {
    "title": {
      "zh": "致命错误（Zephyr 项目文档）",
      "en": "Fatal Errors (Zephyr Project Documentation)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/latest/kernel/services/other/fatal.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 官方文档，已直接抓取。说明栈溢出的硬件保护、用户态内存保护、软件哨兵值与编译器栈金丝雀机制，以及各自检测时机和不能防止数据损坏等限制。",
      "en": "Official Zephyr documentation, fetched directly. It explains hardware stack protection, user-mode memory protection, software sentinel and compiler stack canaries, including detection timing and the limitation that detection does not prevent data corruption."
    }
  },
  "sw-zephyr-tracing": {
    "title": {
      "zh": "追踪（Zephyr 项目文档）",
      "en": "Tracing (Zephyr Project Documentation)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/latest/services/tracing/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 官方文档，已直接抓取。说明追踪钩子、CTF 等序列化格式、主机可视化工具、RTT/ITM/UART/RAM 后端，以及 RAM 环形缓冲区快照在错误处理断点或崩溃后事故分析中的用法。",
      "en": "Official Zephyr documentation, fetched directly. It covers tracing hooks, serialization formats such as CTF, host visualization tools, RTT/ITM/UART/RAM backends, and RAM ring-buffer snapshots for examining events before an error breakpoint or after a crash."
    }
  },
  "sw-zephyr-logging": {
    "title": {
      "zh": "日志（Zephyr 项目文档）",
      "en": "Logging (Zephyr Project Documentation)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/latest/services/logging/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 官方文档，已直接抓取。说明日志前端与后端、默认延迟处理以缩短调用点耗时、UART/RTT 等输出后端、panic 模式改用同步阻塞处理、限流宏等。",
      "en": "Official Zephyr documentation, fetched directly. It covers logging frontend and backends, default deferred processing to shorten the call-site cost, UART/RTT output backends, synchronous blocking processing in panic mode, and rate-limiting macros."
    }
  },
  "sw-linux-mm-index": {
    "title": {
      "zh": "内存管理文档（Linux 内核文档）",
      "en": "Memory Management Documentation (The Linux Kernel documentation)"
    },
    "publisher": {
      "zh": "Linux 内核社区",
      "en": "Linux kernel community"
    },
    "url": "https://docs.kernel.org/mm/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Linux 内核官方文档，已直接抓取。作为内核内存管理子系统的总览，列出物理内存、页表、进程地址、页分配、Slab 分配、页面回收等主题。",
      "en": "Official Linux kernel documentation, fetched directly. It is the overview of the kernel memory-management subsystem, listing physical memory, page tables, process addresses, page allocation, slab allocation, page reclaim and related topics."
    }
  },
  "sw-linux-process-addrs": {
    "title": {
      "zh": "进程地址（Linux 内核文档）",
      "en": "Process Addresses (The Linux Kernel documentation)"
    },
    "publisher": {
      "zh": "Linux 内核社区",
      "en": "Linux kernel community"
    },
    "url": "https://docs.kernel.org/mm/process_addrs.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Linux 内核官方文档，已直接抓取。说明内核用虚拟内存区域（VMA）与 mm 结构跟踪用户态地址空间，并由多级页表把虚拟地址映射到物理地址。",
      "en": "Official Linux kernel documentation, fetched directly. It explains that the kernel tracks user address spaces with virtual memory areas (VMAs) and mm structures, and maps virtual to physical addresses through multi-level page tables."
    }
  },
  "sw-linux-sched-eevdf": {
    "title": {
      "zh": "EEVDF 调度器（Linux 内核文档）",
      "en": "EEVDF Scheduler (The Linux Kernel documentation)"
    },
    "publisher": {
      "zh": "Linux 内核社区",
      "en": "Linux kernel community"
    },
    "url": "https://docs.kernel.org/scheduler/sched-eevdf.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Linux 内核官方文档，已直接抓取。说明 Linux 6.6 起转向 EEVDF，给任务分配虚拟运行时间与 lag，选择 lag 非负且虚拟截止时间最早的任务运行；延迟敏感任务可请求更短时间片。",
      "en": "Official Linux kernel documentation, fetched directly. It explains the transition from CFS to EEVDF starting with Linux 6.6, with virtual run time and lag, selecting eligible tasks by earliest virtual deadline; latency-sensitive tasks can request shorter slices."
    }
  },
  "sw-linux-sched-man": {
    "title": {
      "zh": "sched(7)：CPU 调度概览（Linux man-pages）",
      "en": "sched(7) - overview of CPU scheduling (Linux man-pages project)"
    },
    "publisher": {
      "zh": "Linux man-pages 项目",
      "en": "Linux man-pages project"
    },
    "url": "https://man7.org/linux/man-pages/man7/sched.7.html",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Linux man-pages 项目维护的权威手册页（权威二次文档），已直接抓取。说明 SCHED_FIFO、SCHED_RR、SCHED_DEADLINE 与普通策略，实时优先级 1 至 99，SCHED_DEADLINE 的 Runtime/Deadline/Period 与接纳检查，以及 PREEMPT_RT 已并入主线。",
      "en": "Authoritative manual page maintained by the Linux man-pages project (authoritative secondary documentation), fetched directly. It covers SCHED_FIFO, SCHED_RR, SCHED_DEADLINE and normal policies, real-time priorities 1 to 99, SCHED_DEADLINE runtime/deadline/period and admission control, and the mainline integration of PREEMPT_RT."
    }
  },
  "sw-linux-rt-group": {
    "title": {
      "zh": "实时组调度（Linux 内核文档）",
      "en": "Real-Time Group Scheduling (The Linux Kernel documentation)"
    },
    "publisher": {
      "zh": "Linux 内核社区",
      "en": "Linux kernel community"
    },
    "url": "https://docs.kernel.org/scheduler/sched-rt-group.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Linux 内核官方文档，已直接抓取。说明实时调度关注确定性，通过运行时间配额预留 CPU 带宽；默认周期 1 秒、运行时间 0.95 秒，留 5% 给非实时任务，防止失控实时任务锁死系统。",
      "en": "Official Linux kernel documentation, fetched directly. It explains that real-time scheduling is about determinism and reserves CPU bandwidth through runtime quotas; defaults are a 1-second period and 0.95-second runtime, leaving 5 percent for non-real-time tasks so a runaway real-time task cannot lock up the system."
    }
  },
  "sw-esp-fatal": {
    "title": {
      "zh": "致命错误（ESP-IDF 编程指南，ESP32-S3）",
      "en": "Fatal Errors (ESP-IDF Programming Guide, ESP32-S3)"
    },
    "publisher": {
      "zh": "乐鑫信息科技（Espressif Systems）",
      "en": "Espressif Systems"
    },
    "url": "https://docs.espressif.com/projects/esp-idf/en/latest/esp32s3/api-guides/fatal-errors.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Espressif 官方 ESP-IDF 文档，已直接抓取。说明 panic 处理打印原因、寄存器和 PC:SP 回溯，GDB Stub 与 Core Dump 事故后分析，以及异常码（如 LoadProhibited、StoreProhibited 与 EXCVADDR 的含义）、栈溢出、栈粉碎、堆损坏与 UBSAN 报错。",
      "en": "Official Espressif ESP-IDF documentation, fetched directly. It describes panic handling that prints the cause, registers and PC:SP backtraces, GDB Stub and Core Dump post-mortem analysis, and error codes and messages such as LoadProhibited, StoreProhibited and EXCVADDR, stack overflow, stack smashing, corrupt heap and UBSAN."
    }
  },
  "sw-arm-fault": {
    "title": {
      "zh": "HardFault 状态寄存器 HFSR（Armv8-M 异常模型用户指南）",
      "en": "HardFault Status Register (HFSR) - Armv8-M Exception Model User Guide"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://support.arm.com/documentation/107706/0100/System-exceptions/Fault-exceptions-and-their-causes/HardFaults/HardFault-Status-Register--HFSR-",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方文档。直接抓取只返回标题；搜索摘要确认 HFSR.FORCED 表示故障由可配置故障升级而来、处理程序应检查 CFSR，并说明 HardFault 可由 MemManage、BusFault、UsageFault 升级产生。",
      "en": "Official Arm documentation. Direct fetch returned only the title; search excerpts confirm that HFSR.FORCED indicates escalation from a configurable fault, that the handler should check CFSR, and that HardFault can be escalated from MemManage, BusFault or UsageFault."
    }
  },
  "sw-clang-asan": {
    "title": {
      "zh": "AddressSanitizer（Clang 文档）",
      "en": "AddressSanitizer (Clang documentation)"
    },
    "publisher": {
      "zh": "LLVM/Clang 项目",
      "en": "LLVM/Clang project"
    },
    "url": "https://clang.llvm.org/docs/AddressSanitizer.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Clang 官方文档，已直接抓取。说明 ASan 是编译期插桩加运行库的内存错误检测器，可检测堆/栈/全局变量的越界、释放后使用、重复释放等；典型减速约 2 倍，栈占用可增至约 3 倍；运行库不用于生产可执行文件，支持平台均为富操作系统，不含裸机。",
      "en": "Official Clang documentation, fetched directly. It describes AddressSanitizer as compiler instrumentation plus a runtime library that detects heap, stack and global out-of-bounds accesses, use-after-free, double-free and more; typical slowdown is about 2x and stack use can grow up to 3x; the runtime is not meant for production executables, and supported platforms are rich operating systems, not bare metal."
    }
  },
  "sw-freertos-memory": {
    "title": {
      "zh": "FreeRTOS 堆内存管理",
      "en": "FreeRTOS Heap Memory Management"
    },
    "publisher": {
      "zh": "FreeRTOS",
      "en": "FreeRTOS"
    },
    "url": "https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/09-Memory-management/01-Memory-management",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档。页面为脚本渲染，直接抓取未返回正文；多种堆管理实现（heap_1 至 heap_5）、由 RTOS 分配函数管理堆内存等表述依据官方页面搜索摘要核对。",
      "en": "Official FreeRTOS documentation. The page is script-rendered and returned no body text on direct fetch; statements about multiple heap implementations (heap_1 to heap_5) managed by RTOS allocation functions were checked via the official page's search excerpts."
    }
  },
  "sw-freertos-stackoverflow": {
    "title": {
      "zh": "FreeRTOS 栈使用与栈溢出检查",
      "en": "FreeRTOS Stack Usage and Stack Overflow Checking"
    },
    "publisher": {
      "zh": "FreeRTOS",
      "en": "FreeRTOS"
    },
    "url": "https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/09-Memory-management/02-Stack-usage-and-stack-overflow-checking",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档。页面为脚本渲染，直接抓取未返回正文；通过 configCHECK_FOR_STACK_OVERFLOW 选择两种检查方式、仅适用于内存映射不分段的架构、某些处理器可能在钩子前触发异常等表述依据官方页面搜索摘要核对。",
      "en": "Official FreeRTOS documentation. The page is script-rendered and returned no body text; the two checks selected by configCHECK_FOR_STACK_OVERFLOW, their restriction to architectures without segmented memory maps, and the possibility of a processor fault before the hook runs were checked via official-page search excerpts."
    }
  },
  "sw-freertos-trace": {
    "title": {
      "zh": "FreeRTOS 跟踪钩子宏",
      "en": "Trace Hook Macros (FreeRTOS documentation)"
    },
    "publisher": {
      "zh": "FreeRTOS",
      "en": "FreeRTOS"
    },
    "url": "https://www.freertos.org/Documentation/02-Kernel/02-Kernel-features/09-RTOS-trace-feature",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档。页面为脚本渲染，直接抓取未返回正文；宏需在包含 FreeRTOS.h 前定义、在任务状态变化与队列等内核事件处被调用，且慢速的磁盘打印等 I/O 会破坏实时性，这些表述依据官方页面搜索摘要核对。",
      "en": "Official FreeRTOS documentation. The page is script-rendered and returned no body text; macros must be defined before FreeRTOS.h, are called at kernel events such as task-state changes and queue operations, and slow I/O such as printing to disk breaks real-time behaviour, checked via official-page search excerpts."
    }
  },
  "sw-gnu-ld-scripts": {
    "title": {
      "zh": "链接脚本（GNU ld 文档）",
      "en": "Linker Scripts (GNU ld documentation)"
    },
    "publisher": {
      "zh": "GNU Binutils 项目",
      "en": "GNU Binutils project"
    },
    "url": "https://sourceware.org/binutils/docs/ld/Scripts.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "GNU ld 官方文档，已直接抓取。说明每次链接都由链接脚本控制，其作用是描述输入段到输出段的映射并控制内存布局；未指定时使用内置默认脚本，-T 可替换为自定义脚本。",
      "en": "Official GNU ld documentation, fetched directly. Every link is controlled by a linker script whose main purpose is mapping input sections into the output file and controlling memory layout; a built-in default is used unless -T supplies a custom script."
    }
  },
  "sw-gnu-ld-memory": {
    "title": {
      "zh": "MEMORY 命令（GNU ld 文档）",
      "en": "MEMORY Command (GNU ld documentation)"
    },
    "publisher": {
      "zh": "GNU Binutils 项目",
      "en": "GNU Binutils project"
    },
    "url": "https://sourceware.org/binutils/docs/ld/MEMORY.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "GNU ld 官方文档，已直接抓取。说明 MEMORY 命令描述目标存储区域的位置、大小与属性，并用 >region 把输出段放入区域；区域过满时会警告，合计超出时链接器报错。",
      "en": "Official GNU ld documentation, fetched directly. The MEMORY command describes the location, size and attributes of target memory regions, and output sections are assigned with the >region attribute; the linker warns about regions becoming too full and errors when the combined output sections exceed a region."
    }
  },
  "sw-gcc-overall": {
    "title": {
      "zh": "控制输出种类的选项（GCC 文档）",
      "en": "Options Controlling the Kind of Output (GCC documentation)"
    },
    "publisher": {
      "zh": "GNU 项目",
      "en": "GNU Project"
    },
    "url": "https://gcc.gnu.org/onlinedocs/gcc/Overall-Options.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "GCC 官方文档，已直接抓取。说明编译包含预处理、编译、汇编、链接四个阶段，-E、-S、-c 可分别在预处理、汇编、目标文件后停止，链接把目标文件合并为可执行文件。",
      "en": "Official GCC documentation, fetched directly. Compilation involves preprocessing, compilation proper, assembly and linking; -E, -S and -c stop after preprocessing, assembly or object-file creation, and linking combines objects into an executable."
    }
  },
  "sw-cmake": {
    "title": {
      "zh": "cmake(1)：CMake 参考文档",
      "en": "cmake(1) - CMake Reference Documentation"
    },
    "publisher": {
      "zh": "Kitware / CMake 项目",
      "en": "Kitware / CMake project"
    },
    "url": "https://cmake.org/cmake/help/latest/manual/cmake.1.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "CMake 官方文档，已直接抓取。说明 CMake 是跨平台构建系统生成器：从 CMakeLists.txt 读取目标与依赖，通过生成器为 Make、Ninja 或 IDE 生成本地构建文件。",
      "en": "Official CMake documentation, fetched directly. CMake is a cross-platform buildsystem generator: it reads targets and dependencies from CMakeLists.txt and uses a generator to create local build files for Make, Ninja or an IDE."
    }
  },
  "sw-arm-coresight": {
    "title": {
      "zh": "Arm 架构导论：CoreSight 调试与追踪简介",
      "en": "Learn the architecture - Introducing CoreSight debug and trace"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://support.arm.com/documentation/102520/0101/Next-steps",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方 CoreSight 指南。直接抓取只返回标题；搜索摘要确认 CoreSight 是控制与访问 Arm 处理器调试/追踪功能的体系，ETM 生成指令追踪，数据可存入片上缓冲区或经专用追踪总线输出。",
      "en": "Official Arm CoreSight guide. Direct fetch returned only the title; search excerpts confirm that CoreSight is the infrastructure for controlling and accessing Arm debug and trace, and that an ETM generates trace data captured in an on-chip buffer or sent over a dedicated trace bus."
    }
  },
  "sw-arm-adi": {
    "title": {
      "zh": "Arm 调试接口架构规范 ADIv5.0 至 ADIv5.2（IHI0031）",
      "en": "Arm Debug Interface Architecture Specification ADIv5.0 to ADIv5.2 (IHI0031)"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://support.arm.com/documentation/ihi0031/latest/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方架构规范页。直接抓取返回标题；搜索摘要中的规范正文确认 SWD 使用单根双向数据线 SWDIO 与时钟线 SWCLK，属于同步串行接口。",
      "en": "Official Arm architecture specification page. Direct fetch returned the title; search excerpts of the specification confirm that SWD is a synchronous serial interface with one bidirectional data signal, SWDIO, and one clock signal, SWCLK."
    }
  },
  "sw-segger-interface": {
    "title": {
      "zh": "J-Link 接口说明",
      "en": "J-Link Interface Description"
    },
    "publisher": {
      "zh": "SEGGER",
      "en": "SEGGER"
    },
    "url": "https://www.segger.com/products/debug-probes/j-link/technology/interface-description/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEGGER 官方文档，已直接抓取。说明 SWD 用 SWDCLK 和 SWDIO 取代 5 线 JTAG，复用 TMS/TCK 引脚；SWO 为可选单引脚输出，ITM、DWT 与时间戳可经 SWO 输出。",
      "en": "Official SEGGER documentation, fetched directly. It explains that SWD replaces the 5-pin JTAG port with SWDCLK and SWDIO overlaid on TMS and TCK; SWO is an optional single-pin output through which ITM, DWT and timestamp packets can be sent."
    }
  },
  "sw-segger-rtt": {
    "title": {
      "zh": "RTT：实时传输（SEGGER 知识库）",
      "en": "RTT - Real Time Transfer (SEGGER Knowledge Base)"
    },
    "publisher": {
      "zh": "SEGGER",
      "en": "SEGGER"
    },
    "url": "https://kb.segger.com/RTT",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEGGER 官方知识库，已直接抓取。说明 RTT 在目标 RAM 中使用控制块与环形缓冲区，探针通过后台内存访问读写，无需额外引脚；非阻塞模式在缓冲区满时丢弃数据，阻塞模式可能暂停应用。",
      "en": "Official SEGGER knowledge base, fetched directly. RTT uses a control block and ring buffers in target RAM, accessed by the probe through background memory access without extra pins; non-blocking modes discard data when buffers are full, while blocking mode may pause the application."
    }
  },
  "pr-st-an4488": {
    "title": {
      "zh": "AN4488：STM32F4xxxx 微控制器硬件开发入门",
      "en": "AN4488: Getting started with STM32F4xxxx MCU hardware development"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/an4488-getting-started-with-stm32f4xxxx-mcu-hardware-development-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记：介绍开发 STM32F4 应用所需的最小硬件资源，涵盖电源、时钟、复位、启动模式与调试。",
      "en": "ST application note on the minimum hardware resources needed for STM32F4 applications, covering power supply, clock, reset, boot mode and debug."
    }
  },
  "pr-ti-slaae76": {
    "title": {
      "zh": "MSPM0 G 系列 MCU 硬件开发指南（SLAAE76C）",
      "en": "MSPM0 G-Series MCUs Hardware Development Guide (SLAAE76C)"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/lit/an/slaae76c/slaae76c.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 官方应用笔记：包含硬件设计检查清单，以及电源、复位电路、时钟、去耦电容、调试与 Bootloader 的设计要点。",
      "en": "TI application note with a hardware design checklist plus guidance on power supplies, reset circuitry, clocks, decoupling, debug and bootloader."
    }
  },
  "pr-ti-trm-preface": {
    "title": {
      "zh": "TMS320F28002x 实时微控制器技术参考手册（SPRUIN7C）",
      "en": "TMS320F28002x Real-Time Microcontrollers Technical Reference Manual (SPRUIN7C)"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/document-viewer/lit/html/SPRUIN7C/GUID-A863ED7A-8C9B-4EBE-A520-6D28D962E1E4",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 技术参考手册的“关于本手册”说明：TRM 不是数据手册的替代品，而是配套指南，用于说明寄存器与编程细节。",
      "en": "The 'About This Manual' preface states the TRM is not a substitute for the data sheet but a companion guide explaining programming and register details."
    }
  },
  "pr-microchip-avr-datasheet": {
    "title": {
      "zh": "获取器件数据手册（AVR 在线文档）",
      "en": "Get the Device Data Sheet (AVR online documentation)"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://onlinedocs.microchip.com/oxy/GUID-8EE9816E-EB3F-4C1F-A699-52C634DF924D-en-US-1/GUID-8D92EEAB-2664-4D96-A52A-8EE269261513.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 在线文档：说明 AVR 文档分为数据手册（器件描述、外设数量、引脚与电气特性）和勘误（已知问题），并要求核对 PDF 文档。",
      "en": "Microchip online documentation: AVR documentation is divided into a data sheet (device description, peripheral count, pinout and electrical characteristics) and errata (known issues), and users should verify the PDF documents."
    }
  },
  "pr-microchip-dspic33a-docs": {
    "title": {
      "zh": "dsPIC33A 支持文档",
      "en": "dsPIC33A Support Documentation"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://developerhelp.microchip.com/xwiki/bin/view/products/mcu-mpu/dspic/33a/getting-started-vscode/support-docs/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 开发者帮助：数据手册是主要设计文档，勘误说明性能与规格的偏差，并尽可能给出固件规避建议。",
      "en": "Microchip Developer Help: the data sheet is the primary design document; the errata outlines deviations from the device specification and, where possible, firmware recommendations to mitigate them."
    }
  },
  "pr-ti-mspm0g3507": {
    "title": {
      "zh": "MSPM0G3507 微控制器产品页",
      "en": "MSPM0G3507 Microcontroller Product Page"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/product/MSPM0G3507",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 产品页的技术文档列表：将技术参考手册（TRM）、勘误等文档分栏列出。",
      "en": "TI product page whose technical documentation list presents the Technical Reference Manual, errata and other documents separately."
    }
  },
  "pr-st-es0340": {
    "title": {
      "zh": "ES0340：STM32F101xC/D/E 与 STM32F103xC/D/E 高密度器件勘误",
      "en": "ES0340: STM32F101xC/D/E and STM32F103xC/D/E high-density device errata"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/errata_sheet/cd00197763-stm32f101xc-d-e-and-stm32f103xc-d-e-high-density-device-limitations-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 勘误表：列出适用器件，并汇总内核、系统与文档勘误。",
      "en": "ST errata sheet listing the applicable devices and summarizing core, system and documentation errata."
    }
  },
  "pr-st-an2629": {
    "title": {
      "zh": "AN2629：STM32F101xx、STM32F102xx、STM32F103xx 低功耗模式",
      "en": "AN2629: STM32F101xx, STM32F102xx and STM32F103xx low-power modes"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/an2629-stm32f101xx-stm32f102xx-and-stm32f103xx-lowpower-modes-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记：介绍 STM32F1 的低功耗模式、进入/退出条件与唤醒源，并提示在功耗、启动时间和唤醒源之间折中。",
      "en": "ST application note on STM32F1 low-power modes, entry/exit conditions and wake-up sources, framing the trade-off among consumption, start-up time and wake-up sources."
    }
  },
  "pr-st-an5652": {
    "title": {
      "zh": "AN5652：STM32U5 系列功耗优化",
      "en": "AN5652: STM32U5 series power optimization"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/application_note/an5652-stm32u5-series-power-optimization-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方应用笔记：给出平均电流估算式，并按唤醒时间、所需外设和休眠时长选择低功耗模式；含时钟与 GPIO 配置建议。",
      "en": "ST application note giving an average-current formula, mode selection by wake-up time, required peripherals and sleep duration, and clock/GPIO recommendations."
    }
  },
  "pr-nxp-an14447": {
    "title": {
      "zh": "AN14447：MCXA156 系列低功耗模式与唤醒优化",
      "en": "AN14447: MCXA156 series low-power modes and wake-up optimization"
    },
    "publisher": {
      "zh": "恩智浦半导体（NXP Semiconductors）",
      "en": "NXP Semiconductors"
    },
    "url": "https://www.nxp.com.cn/docs/en/application-note/AN14447.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "NXP 官方应用笔记：介绍电源域与功耗模式、唤醒源、典型唤醒时间及低功耗优化方法。",
      "en": "NXP application note on power domains, power modes, wake-up sources, typical wake-up times and low-power optimization for MCXA156."
    }
  },
  "pr-microchip-lowpower": {
    "title": {
      "zh": "8 位 PIC MCU 低功耗策略",
      "en": "8-bit PIC MCU Low-Power Strategies"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://developerhelp.microchip.com/xwiki/bin/view/products/mcu-mpu/8bit-pic/low-power-overview/strategies/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 开发者帮助：介绍睡眠模式、由中断或看门狗复位唤醒，以及 Two-Speed Startup 缩短唤醒时间等策略。",
      "en": "Microchip Developer Help on Sleep mode, wake-up by interrupts or watchdog resets, and Two-Speed Startup to shorten wake-up time."
    }
  },
  "pr-st-iwdg": {
    "title": {
      "zh": "STM32G0 独立看门狗（IWDG）产品培训",
      "en": "STM32G0 Independent Watchdog (IWDG) Product Training"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/product_training/STM32G0-WDG_TIMERS-Independent-Watchdog-IWDG.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 培训材料：IWDG 由专用 LSI 时钟驱动，在主时钟故障或 Stop 模式下仍可工作，并可在复位后由硬件自动使能。",
      "en": "ST training material: the IWDG is clocked by the dedicated LSI, remains active if the main clock fails or in Stop mode, and can be enabled automatically in hardware after reset."
    }
  },
  "pr-st-um3346": {
    "title": {
      "zh": "UM3346：STM32N6 系列安全手册",
      "en": "UM3346: STM32N6 Series Safety Manual"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/user_manual/um3346-stm32n6-series-safety-manual-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 安全手册：把独立看门狗列为安全机制，可检测内部主时钟等故障并以复位信号报错。",
      "en": "ST safety manual listing the independent watchdog as a safety mechanism that can detect failures such as a degraded main clock and report them by generating a reset."
    }
  },
  "pr-ti-slaa987": {
    "title": {
      "zh": "应用简报 SLAA987：看门狗定时器",
      "en": "Application Brief SLAA987: Watchdog Timers"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/lit/an/slaa987/slaa987.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 应用简报：看门狗可检测 MCU 的非法软件状态，并在超时后触发受控复位；可配置超时时间。",
      "en": "TI application brief: a watchdog detects invalid software states in an MCU and initiates a controlled reset when the timeout expires; the timeout is configurable."
    }
  },
  "pr-ti-slau369": {
    "title": {
      "zh": "MSP430 看门狗定时器 WDT_A（SLAU369 用户指南节选）",
      "en": "MSP430 Watchdog Timer WDT_A (SLAU369 user guide excerpt)"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/lit/ug/slau369/slau369.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 用户指南：WDT_A 的主要功能是在软件出错后实现受控的系统重启，计时间隔到期即产生系统复位。",
      "en": "TI user guide: the primary function of WDT_A is a controlled system restart after a software problem; an expired interval generates a system reset."
    }
  },
  "pr-adi-watchdog": {
    "title": {
      "zh": "提升工业功能安全 第 4 部分：用看门狗定时器监控程序执行序列",
      "en": "Improving Industrial Functional Safety, Part 4: Program Sequence Monitoring Using Watchdog Timers"
    },
    "publisher": {
      "zh": "亚德诺半导体（Analog Devices）",
      "en": "Analog Devices"
    },
    "url": "https://www.analog.com/media/en/analog-dialogue/volume-59/number-4/improving-industrial-functional-safety-part-4.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ADI《模拟对话》技术文章：讨论 IEC 61508-2 对程序执行监控的诊断技术，包括独立时基、窗口看门狗与时间/逻辑监控。",
      "en": "Analog Dialogue technical article discussing IEC 61508-2 diagnostic techniques for program-sequence monitoring, including independent time bases, window watchdogs and temporal/logical monitoring."
    }
  },
  "pr-mcuboot-design": {
    "title": {
      "zh": "MCUboot 设计文档",
      "en": "MCUboot Design"
    },
    "publisher": {
      "zh": "MCUboot 项目",
      "en": "MCUboot project"
    },
    "url": "https://docs.mcuboot.com/design.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MCUboot 官方文档：描述镜像格式、primary/secondary 槽、测试交换与回滚、完整性与签名验证、防降级、镜像依赖与断电恢复。",
      "en": "Official MCUboot documentation covering image format, primary/secondary slots, test swap and revert, integrity and signature verification, downgrade prevention, image dependencies and power-loss recovery."
    }
  },
  "pr-zephyr-smp-image": {
    "title": {
      "zh": "Zephyr 文档：应用/软件镜像管理组（SMP）",
      "en": "Zephyr Documentation: Application/software image management group (SMP)"
    },
    "publisher": {
      "zh": "Zephyr 项目",
      "en": "Zephyr Project"
    },
    "url": "https://docs.zephyrproject.org/4.5.0/services/device_mgmt/smp_groups/smp_group_1.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Zephyr 4.5.0 官方文档：说明镜像的 primary/secondary 槽、待定/已确认/激活状态以及 MCUboot 在启动时交换槽位的职责。",
      "en": "Zephyr 4.5.0 documentation on primary/secondary image slots, pending/confirmed/active states, and MCUboot's role in swapping slots at boot."
    }
  },
  "pr-semver": {
    "title": {
      "zh": "语义化版本 2.0.0",
      "en": "Semantic Versioning 2.0.0"
    },
    "publisher": {
      "zh": "语义化版本项目（semver.org）",
      "en": "Semantic Versioning (semver.org)"
    },
    "url": "https://semver.org/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SemVer 2.0.0 原始规范：MAJOR.MINOR.PATCH 的递增规则、已发布版本不可修改、预发布版本的优先级等。",
      "en": "The original SemVer 2.0.0 specification: MAJOR.MINOR.PATCH increment rules, immutability of released versions and pre-release precedence."
    }
  },
  "pr-iso-24089": {
    "title": {
      "zh": "ISO 24089:2023 道路车辆 — 软件更新工程",
      "en": "ISO 24089:2023 Road vehicles — Software update engineering"
    },
    "publisher": {
      "zh": "国际标准化组织（ISO）",
      "en": "International Organization for Standardization (ISO)"
    },
    "url": "https://www.iso.org/standard/77796.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方页面：规定道路车辆软件更新工程在组织层面和项目层面的要求与建议，适用于车辆、系统、ECU 及更新包。",
      "en": "ISO official page: requirements and recommendations for road-vehicle software update engineering at organizational and project level, covering vehicles, systems, ECUs and update packages."
    }
  },
  "pr-ipa-guide": {
    "title": {
      "zh": "嵌入式系统开发流程参考：嵌入式软件开发流程指南",
      "en": "Embedded System Development Process Reference: Development Process Guide for Embedded Software"
    },
    "publisher": {
      "zh": "日本信息处理推进机构（IPA）",
      "en": "Information-technology Promotion Agency, Japan (IPA)"
    },
    "url": "https://www.ipa.go.jp/archive/publish/qv6pgp0000000y6r-att/000028853.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IPA 发布的嵌入式开发流程指南：按系统需求、系统架构（含软硬件分工）、软件需求、软件设计、实现、集成测试与系统测试等阶段组织活动。",
      "en": "IPA guide for embedded development organizing activities into system requirements, system architecture (including hardware/software allocation), software requirements, software design, implementation, integration testing and system testing."
    }
  },
  "pr-iso-12207": {
    "title": {
      "zh": "ISO/IEC/IEEE 12207:2017 系统与软件工程 — 软件生命周期过程",
      "en": "ISO/IEC/IEEE 12207:2017 Systems and software engineering — Software life cycle processes"
    },
    "publisher": {
      "zh": "ISO/IEC/IEEE",
      "en": "ISO/IEC/IEEE"
    },
    "url": "https://www.iso.org/standard/63712.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方页面：定义软件生命周期过程，可用于组织或项目内定义、控制和改进软件生命周期过程。",
      "en": "ISO official page: defines software life-cycle processes that can be employed to define, control and improve software life-cycle processes within an organization or project."
    }
  },
  "pr-sei-vmodel": {
    "title": {
      "zh": "SEI：敏捷在采办中的陷阱——V 的底部",
      "en": "SEI: Agile Pitfall in Acquisition — The Bottom of the V"
    },
    "publisher": {
      "zh": "卡内基梅隆大学软件工程研究所（SEI）",
      "en": "Software Engineering Institute, Carnegie Mellon University"
    },
    "url": "https://sei.cmu.edu/library/agile-pitfall-in-acquisition-the-bottom-of-the-v/",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEI 技术文章/视频摘要：描述 V 模型左侧为需求、架构与设计，底部为实现，右侧为验证与确认活动。",
      "en": "SEI article/video abstract describing the V-model: requirements, architecture and design on the left branch, implementation at the bottom, verification and validation on the right."
    }
  },
  "auto-autosar-cp-layered": {
    "title": {
      "zh": "AUTOSAR Classic Platform 分层软件架构说明（R24-11）",
      "en": "AUTOSAR Classic Platform — Explanation of Layered Software Architecture (R24-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_EXP_LayeredSoftwareArchitecture.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方说明文档：最高层分为应用、运行时环境（RTE）与基础软件（BSW），BSW 再分服务、ECU 抽象与微控制器抽象层。",
      "en": "Official AUTOSAR explanatory document: top-level layers are Application, Runtime Environment (RTE) and Basic Software (BSW), with BSW split into services, ECU abstraction and microcontroller abstraction."
    }
  },
  "auto-autosar-cp-page": {
    "title": {
      "zh": "AUTOSAR Classic Platform 标准页",
      "en": "AUTOSAR Classic Platform standards page"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/standards/classic-platform",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官网：Classic Platform 在最高抽象层分为应用、RTE 与基础软件三层，RTE 实现应用与基础软件的解耦与数据交换控制。",
      "en": "AUTOSAR website: Classic Platform distinguishes Application, RTE and Basic Software layers; the RTE separates application from basic software and controls data exchange."
    }
  },
  "auto-mathworks-platform-comparison": {
    "title": {
      "zh": "AUTOSAR Classic 与 Adaptive 平台的比较",
      "en": "AUTOSAR Classic and Adaptive Platform comparison"
    },
    "publisher": {
      "zh": "MathWorks",
      "en": "MathWorks"
    },
    "url": "https://www.mathworks.com/help/autosar/ug/autosar-platform-comparison.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MathWorks 文档：比较 Classic 与 Adaptive 两个平台，指出 Adaptive 是面向高性能计算的分布式、面向服务架构，并说明 Classic 的 RTE 与 BSW 分层。",
      "en": "MathWorks documentation comparing Classic and Adaptive: Adaptive is a distributed, service-oriented architecture for high-performance computing; Classic uses the RTE and BSW layers."
    }
  },
  "auto-autosar-ap-swarch": {
    "title": {
      "zh": "AUTOSAR Adaptive Platform 软件架构说明（R24-11）",
      "en": "AUTOSAR Adaptive Platform — Explanation of Adaptive Platform Software Architecture (R24-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R24-11/AP/AUTOSAR_AP_EXP_SWArchitecture.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方说明文档：面向服务架构中服务可位于本 ECU 或远端 ECU，应用代码相同，由通信基础设施屏蔽位置差异。",
      "en": "Official AUTOSAR explanatory document: in the service-oriented architecture a service can be local or on a remote ECU; the application code is the same and the communication infrastructure hides the location difference."
    }
  },
  "auto-autosar-ap-page": {
    "title": {
      "zh": "AUTOSAR Adaptive Platform 标准页",
      "en": "AUTOSAR Adaptive Platform standards page"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/standards/adaptive-platform",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官网：Adaptive 的面向服务架构支持运行时动态发现服务；ARA 提供标准接口，以 ARXML 描述接口、通信与执行条件，并列出 ara::com 等功能集群。",
      "en": "AUTOSAR website: Adaptive's SOA supports runtime service discovery; ARA provides standardized interfaces described with ARXML, and the page lists functional clusters such as ara::com."
    }
  },
  "auto-autosar-ap-platformdesign": {
    "title": {
      "zh": "AUTOSAR Adaptive Platform 平台设计说明（R21-11）",
      "en": "AUTOSAR Adaptive Platform — Explanation of Platform Design (R21-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_EXP_PlatformDesign.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方说明文档：通信管理支持机器内与跨机器的服务通信，服务由事件、方法与字段组合而成。",
      "en": "Official AUTOSAR explanatory document: communication management supports intra-machine and inter-machine service communication, and a service combines events, methods and fields."
    }
  },
  "auto-vector-adaptive-2019": {
    "title": {
      "zh": "基于 AUTOSAR Adaptive 的 E/E 架构（ATZ 技术文章）",
      "en": "E/E Architectures with AUTOSAR Adaptive (ATZ technical article)"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://cdn.vector.com/cms/content/know-how/_technical-articles/AUTOSAR/AUTOSAR_Adaptive_Architecture_ATZ_201905_PressArticle_EN.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 技术文章：解释域/中央服务器架构如何解耦 ECU，对比 Classic 的静态配置与 Adaptive 的动态部署，并讨论二者互操作。",
      "en": "Vector technical article explaining how domain and central-server architectures decouple ECUs, contrasting Classic's static configuration with Adaptive's dynamic deployment and discussing their interoperability."
    }
  },
  "auto-ti-spry345": {
    "title": {
      "zh": "区域架构如何铺平通往完全软件定义汽车之路（SPRY345C 白皮书）",
      "en": "How a Zone Architecture Paves the Way to a Fully Software-Defined Vehicle (SPRY345C white paper)"
    },
    "publisher": {
      "zh": "德州仪器（Texas Instruments）",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/document-viewer/lit/html/spry345",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "TI 白皮书：对比按功能组织的域架构与按车辆地理位置分组的区域架构，并讨论配电、传感器/执行器与数据平面挑战。",
      "en": "TI white paper contrasting domain architectures organized by function with zone architectures grouped by geographical location, and discussing power distribution, sensor/actuator and data-plane challenges."
    }
  },
  "auto-infineon-sdv": {
    "title": {
      "zh": "软件定义汽车的变革力量",
      "en": "The transformative power of a software-defined vehicle"
    },
    "publisher": {
      "zh": "英飞凌科技（Infineon Technologies）",
      "en": "Infineon Technologies"
    },
    "url": "https://www.infineon.com/our-stories/software-defined-vehicles",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "英飞凌专题文章：认为传统多 ECU 分布式 E/E 架构难以应对软件定义汽车的复杂度，行业正转向按物理区域划分、带区域控制器和中央高性能计算机的架构。",
      "en": "Infineon feature article: traditional distributed E/E architectures with many ECUs cannot handle SDV complexity, and the industry is moving to zonal architectures with local controllers and central high-performance computers."
    }
  },
  "auto-infineon-zcu": {
    "title": {
      "zh": "区域控制单元（ZCU）",
      "en": "Zone Control Unit (ZCU)"
    },
    "publisher": {
      "zh": "英飞凌科技（Infineon Technologies）",
      "en": "Infineon Technologies"
    },
    "url": "https://www.infineon.com/application/automotive-zonal-controller",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "英飞凌应用页：介绍从域架构向带中央计算的区域架构演进，区域控制器汇集本地端点并承担配电，有助于优化线束。",
      "en": "Infineon application page on the shift from domain to zonal architecture with central computing; zone controllers aggregate local endpoints and handle power distribution, helping optimize wiring harnesses."
    }
  },
  "auto-renesas-ee": {
    "title": {
      "zh": "瑞萨电子 E/E 架构战略",
      "en": "Renesas Strategy for E/E Architecture"
    },
    "publisher": {
      "zh": "瑞萨电子（Renesas Electronics）",
      "en": "Renesas Electronics"
    },
    "url": "https://www.renesas.com/en/blogs/renesas-strategy-ee-architecture",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "瑞萨技术博客：域架构按功能分配优化，区域架构按 ECU 物理位置优化；从域向区域迁移需要打破功能并重新分配到 ECU。",
      "en": "Renesas technical blog: domain architecture is optimized by function allocation while zone architecture is optimized by physical ECU location; moving from domain to zone requires breaking up functions and reallocating them to ECUs."
    }
  },
  "auto-autosar-cp-sws-os": {
    "title": {
      "zh": "AUTOSAR Classic Platform 操作系统规范（R24-11）",
      "en": "AUTOSAR Classic Platform — Specification of Operating System (R24-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_SWS_OS.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方规范：基于 OSEK OS 的固定优先级调度、中断处理、OS 服务保护、StartOS/ShutdownOS，以及时间保护与栈监控等扩展。",
      "en": "Official AUTOSAR specification: OSEK OS-based fixed-priority scheduling, interrupt handling, OS service protection, StartOS/ShutdownOS, plus extensions such as timing protection and stack monitoring."
    }
  },
  "auto-autosar-cp-rs-os": {
    "title": {
      "zh": "AUTOSAR Classic Platform 操作系统需求规范（R24-11）",
      "en": "AUTOSAR Classic Platform — Requirements Specification of Operating System (R24-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R24-11/CP/AUTOSAR_CP_RS_OS.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方需求规范：定义 OS 可扩展等级，Class 1 为 OSEK OS 加调度表，Class 2 加时间保护，Class 3 加内存保护，Class 4 同时包含两者。",
      "en": "Official AUTOSAR requirements specification defining OS scalability classes: Class 1 = OSEK OS + schedule tables, Class 2 adds timing protection, Class 3 memory protection, Class 4 both."
    }
  },
  "auto-osek-os21": {
    "title": {
      "zh": "OSEK/VDX 操作系统规范 2.1 修订版 1",
      "en": "OSEK/VDX Operating System Specification 2.1 revision 1"
    },
    "publisher": {
      "zh": "OSEK/VDX",
      "en": "OSEK/VDX"
    },
    "url": "https://www.osek-vdx.org/mirror/os21r1.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "OSEK/VDX 官方规范（2000 年 11 月）：为汽车 ECU 定义标准化实时操作系统接口，包括任务管理、事件、资源、报警与错误处理。",
      "en": "Official OSEK/VDX specification (November 2000): a standardized real-time OS interface for automotive ECUs, including task management, events, resources, alarms and error handling."
    }
  },
  "auto-vector-task-scheduling": {
    "title": {
      "zh": "AUTOSAR 中的高速任务调度",
      "en": "High-Rate Task Scheduling within AUTOSAR"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://cdn.vector.com/cms/content/know-how/_technical-articles/AUTOSAR/AUTOSAR_Task_Scheduling_VU_201507_PressArticle_EN.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 技术文章：介绍 AUTOSAR OS 的可扩展等级，指出 Class 1 在 OSEK/VDX 标准操作系统基础上增加调度表。",
      "en": "Vector technical article on AUTOSAR OS scalability classes, noting that Class 1 extends the OSEK/VDX standard OS with schedule tables."
    }
  },
  "auto-elektrobit-os": {
    "title": {
      "zh": "AUTOSAR OS 介绍及特性应用",
      "en": "AUTOSAR OS Introduction and Feature Application"
    },
    "publisher": {
      "zh": "Elektrobit",
      "en": "Elektrobit"
    },
    "url": "https://www.elektrobit.cn/wp-content/uploads/dlm_uploads/2024/08/Elektrobit_AUTOSAR-OS-introduction-and-characteristics-application.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Elektrobit 厂商培训资料：介绍 AUTOSAR OS 的可扩展等级，说明时间保护、内存保护、服务保护、可信函数与 OS-Application，并提示内存保护依赖 MPU/MMU。",
      "en": "Elektrobit vendor training material on AUTOSAR OS scalability classes, timing/memory/service protection, trusted functions and OS-Applications, noting that memory protection needs an MPU/MMU."
    }
  },
  "auto-iso-26262": {
    "title": {
      "zh": "ISO 26262-1:2018 道路车辆 — 功能安全 — 第 1 部分：术语",
      "en": "ISO 26262-1:2018 Road vehicles — Functional safety — Part 1: Vocabulary"
    },
    "publisher": {
      "zh": "国际标准化组织（ISO）",
      "en": "International Organization for Standardization (ISO)"
    },
    "url": "https://www.iso.org/standard/68383.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方页面：说明 ISO 26262 适用于批量生产道路车辆中与安全相关的 E/E 系统，提供功能安全框架并以风险为导向确定 ASIL。",
      "en": "ISO official page: ISO 26262 applies to safety-related E/E systems in series-production road vehicles and provides a risk-based functional safety framework with ASILs."
    }
  },
  "auto-iso-26262-3": {
    "title": {
      "zh": "ISO 26262-3:2018 道路车辆 — 功能安全 — 第 3 部分：概念阶段",
      "en": "ISO 26262-3:2018 Road vehicles — Functional safety — Part 3: Concept phase"
    },
    "publisher": {
      "zh": "国际标准化组织（ISO）",
      "en": "International Organization for Standardization (ISO)"
    },
    "url": "https://www.iso.org/standard/68385.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方页面：概念阶段包括相关项定义、危害分析与风险评估（HARA）以及功能安全概念。",
      "en": "ISO official page: the concept phase covers item definition, hazard analysis and risk assessment (HARA) and the functional safety concept."
    }
  },
  "auto-nhtsa-asil": {
    "title": {
      "zh": "NHTSA 研究报告：线控转向中的 ASIL 评估",
      "en": "NHTSA research report: ASIL assessment in Steer-by-Wire"
    },
    "publisher": {
      "zh": "美国国家公路交通安全管理局（NHTSA）",
      "en": "National Highway Traffic Safety Administration (NHTSA)"
    },
    "url": "https://www.nhtsa.gov/sites/nhtsa.gov/files/documents/13502_812576_steerbywire.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "美国政府研究报告：其 ASIL 评估一节引用 ISO 26262 第 3 部分，按严重度、暴露概率和可控性评估 ASIL。",
      "en": "U.S. government research report whose ASIL assessment section cites ISO 26262 Part 3 and evaluates ASIL by severity, exposure and controllability."
    }
  },
  "auto-springer-asil": {
    "title": {
      "zh": "技术、法律与经济风险（Springer 书籍章节）",
      "en": "Technical, Legal, and Economic Risks (Springer book chapter)"
    },
    "publisher": {
      "zh": "Springer",
      "en": "Springer"
    },
    "url": "https://rd.springer.com/chapter/10.1007/978-3-658-34293-7_4",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "专业书籍章节：解释 ASIL A–D 四个等级（D 最严格）及 QM 分类；属 ISO 26262 的二手解释资料。",
      "en": "Expert book chapter explaining the four ASIL levels A–D (D strictest) and the QM class; a secondary explanation of ISO 26262."
    }
  },
  "auto-iso-sae-21434": {
    "title": {
      "zh": "ISO/SAE 21434:2021 道路车辆 — 网络安全工程",
      "en": "ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering"
    },
    "publisher": {
      "zh": "国际标准化组织（ISO）与 SAE International",
      "en": "ISO and SAE International"
    },
    "url": "https://www.iso.org/standard/70918.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方页面：规定道路车辆 E/E 系统在概念、开发、生产、运行、维护与报废阶段的网络安全风险管理工程要求。",
      "en": "ISO official page: engineering requirements for cybersecurity risk management of road-vehicle E/E systems across concept, development, production, operation, maintenance and decommissioning."
    }
  },
  "auto-unece-r155": {
    "title": {
      "zh": "联合国第 155 号法规：网络安全与网络安全管理系统（修正案 3）",
      "en": "UN Regulation No. 155: Cyber security and cyber security management system (amendment 3)"
    },
    "publisher": {
      "zh": "联合国欧洲经济委员会（UNECE）",
      "en": "United Nations Economic Commission for Europe (UNECE)"
    },
    "url": "https://unece.org/sites/default/files/2025-04/R155am3e.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "UNECE 官方法规文本：关于车辆网络安全与网络安全管理系统（CSMS）型式批准的统一规定，要求制造商持有有效的 CSMS 合规证书。",
      "en": "Official UNECE regulation text: uniform provisions for vehicle approval regarding cyber security and the Cyber Security Management System (CSMS), requiring a valid CSMS certificate of compliance."
    }
  },
  "auto-unece-r156": {
    "title": {
      "zh": "联合国第 156 号法规：软件更新与软件更新管理系统",
      "en": "UN Regulation No. 156: Software update and software update management system"
    },
    "publisher": {
      "zh": "联合国欧洲经济委员会（UNECE）",
      "en": "United Nations Economic Commission for Europe (UNECE)"
    },
    "url": "https://unece.org/sites/default/files/2024-03/R156e%20(2).pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "UNECE 官方法规文本：适用于允许软件更新的 M、N、O、R、S、T 类车辆，定义软件更新管理系统（SUMS）并规定其要求。",
      "en": "Official UNECE regulation text: applies to M, N, O, R, S and T category vehicles that permit software updates, defines the Software Update Management System (SUMS) and sets out its requirements."
    }
  },
  "auto-autosar-safety-overview": {
    "title": {
      "zh": "AUTOSAR Adaptive Platform 安全概述（R21-11）",
      "en": "AUTOSAR Adaptive Platform — Explanation of Safety Overview (R21-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R21-11/AP/AUTOSAR_EXP_SafetyOverview.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方说明文档：介绍 Adaptive Platform 的安全措施与 ISO 26262 的关系，并明确指出使用 Adaptive Platform 并不蕴含 ISO 26262-10 合规。",
      "en": "Official AUTOSAR explanatory document on Adaptive Platform safety measures and ISO 26262, explicitly stating that use of the Adaptive Platform does not imply ISO 26262-10 compliance."
    }
  },
  "auto-autosar-security-overview": {
    "title": {
      "zh": "AUTOSAR 安全概述（R24-11）",
      "en": "AUTOSAR Security Overview (R24-11)"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/standards/R24-11/FO/AUTOSAR_FO_EXP_SecurityOverview.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 官方安全概述：讨论软件漏洞导致的未授权系统操控、权限提升与持久化篡改等风险，并梳理现有安全解决方案。",
      "en": "Official AUTOSAR security overview discussing risks such as unauthorized system manipulation, privilege escalation and persistent tampering from software vulnerabilities, and surveying existing security solutions."
    }
  },
  "auto-nen-iso26262-preview": {
    "title": {
      "zh": "ISO 26262 系列标准预览（NEN）",
      "en": "ISO 26262 series standards preview (NEN)"
    },
    "publisher": {
      "zh": "荷兰标准学会（NEN）",
      "en": "NEN (Netherlands Standardization Institute)"
    },
    "url": "https://www.nen.nl/en/norm/pdf/preview/document/254602/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "标准机构提供的 ISO 26262 预览：说明该系列以 V 模型为参考过程模型，并对功能安全管理、设计、实现、验证、确认等提出要求。",
      "en": "Standards-body preview of ISO 26262: the series uses the V-model as a reference process model and sets requirements for functional safety management, design, implementation, verification and confirmation."
    }
  },
  "pr-microchip-pic18-errata": {
    "title": {
      "zh": "PIC18F87J90 系列硅片勘误与数据手册澄清",
      "en": "PIC18F87J90 Family Silicon Errata and Data Sheet Clarification"
    },
    "publisher": {
      "zh": "Microchip Technology",
      "en": "Microchip Technology"
    },
    "url": "https://ww1.microchip.com/downloads/cn/DeviceDoc/cn539619.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Microchip 勘误文档：说明除文中异常外器件符合当前数据手册，并按硅片修订版（Device/Revision ID）列出问题。",
      "en": "Microchip errata document: devices conform to the current data sheet except for the listed anomalies, which apply to the silicon revisions identified by Device/Revision ID."
    }
  },
  "auto-vector-ee-trends": {
    "title": {
      "zh": "EE 趋势：汽车电子电气架构的方向（Vector 2019 演讲）",
      "en": "EE Trends: Setting the Direction of Automotive E/E (Vector 2019 presentation)"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://cdn.vector.com/cms/content/events/2019/VA/VECO19/Day_1/2020_-_Setting_the_Direction_of_Automotive_EE_-_Dr._Gunther_Heling.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 演讲：对比 Classic 的静态、编译期配置与 Adaptive 的动态、运行时配置，并指出两者互通、Classic 可支撑 Adaptive 的失效可运行。",
      "en": "Vector presentation contrasting Classic's static, compile-time configuration with Adaptive's dynamic, runtime configuration, noting interoperability and Classic support for Adaptive fail-operational behavior."
    }
  },
  "auto-vector-adaptive-veco2019": {
    "title": {
      "zh": "Adaptive AUTOSAR 解决方案（Vector 2019 演讲）",
      "en": "Solution Adaptive AUTOSAR (Vector 2019 presentation)"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://cdn.vector.com/cms/content/events/2019/VA/VECO19/Day_2/Adaptive_AUTOSAR_-_Ralf_Fritz.pdf",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 演讲：介绍 ara::com 面向服务通信、SOME/IP、位置透明、多种通信绑定与共享内存优化，并指出 POSIX PSE51 是可用的操作系统 API 子集。",
      "en": "Vector presentation on ara::com service-oriented communication, SOME/IP, location transparency, multiple bindings and shared-memory optimization, noting POSIX PSE51 as the usable OS API subset."
    }
  },
  "lrn-cs50-c": {
    "title": {
      "zh": "CS50 2026 秋季课程：C 语言周",
      "en": "CS50 Fall 2026: Week on C"
    },
    "publisher": {
      "zh": "哈佛大学",
      "en": "Harvard University"
    },
    "url": "https://cs50.harvard.edu/college/2026/fall/weeks/c/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方课程页，列出 C 周涵盖的源码、机器码、编译器、数据类型与循环等主题及讲义。",
      "en": "Official course page listing the topics and materials for the C week, including source code, machine code, compilers, data types and loops."
    }
  },
  "lrn-missing-semester": {
    "title": {
      "zh": "Missing Semester：我们为什么开这门课",
      "en": "Missing Semester: Why we are teaching this class"
    },
    "publisher": {
      "zh": "麻省理工学院",
      "en": "Massachusetts Institute of Technology"
    },
    "url": "https://missing.csail.mit.edu/about/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方课程说明页，介绍 shell、版本控制、文本编辑、测试与代码质量等实用工具技能。",
      "en": "Official course rationale page covering practical tool skills such as the shell, version control, text editing, testing and code quality."
    }
  },
  "lrn-stm32-step": {
    "title": {
      "zh": "STM32StepByStep：STM32 入门",
      "en": "STM32StepByStep: Getting started with STM32"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics"
    },
    "url": "https://wiki.stmicroelectronics.cn/stm32mcu/index.php?title=STM32StepByStep:Getting_started_with_STM32_:_STM32_step_by_step&oldid=51792",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方 wiki 的分步入门页，列出安装工具、在 STM32CubeIDE 调试模式下运行首个程序等步骤；本次通过检索摘要核对。",
      "en": "Official ST wiki step-by-step introduction listing tool installation and running a first program in STM32CubeIDE debug mode; checked via search excerpts in this review."
    }
  },
  "lrn-stm32-moocs": {
    "title": {
      "zh": "STM32 MOOCs（大规模开放在线课程）",
      "en": "STM32 MOOCs (Massive Open Online Courses)"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/content/st_com/en/support/learning/stm32-moocs.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方页面，说明提供由 ST 技术专家讲授的免费在线课程，部分课程需要配套 STM32 Discovery 套件。",
      "en": "Official ST page describing free online courses taught by ST technology experts; some courses require an applicable STM32 Discovery kit."
    }
  },
  "lrn-nand2tetris": {
    "title": {
      "zh": "Nand2Tetris 课程官网",
      "en": "Nand2Tetris course website"
    },
    "publisher": {
      "zh": "Nand2Tetris 项目",
      "en": "Nand2Tetris project"
    },
    "url": "https://www.nand2tetris.org/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "课程与教材官网；检索摘要说明课程通过 12 个递进项目，引导学习者从逻辑门构建完整的计算机系统。",
      "en": "Official course and textbook site; the indexed summary says the course uses 12 progressive projects to guide learners from logic gates to a complete computer system."
    }
  },
  "lrn-freertos-rtos-fundamentals": {
    "title": {
      "zh": "RTOS 基础知识",
      "en": "RTOS Fundamentals"
    },
    "publisher": {
      "zh": "FreeRTOS（Amazon Web Services）",
      "en": "FreeRTOS (Amazon Web Services)"
    },
    "url": "https://www.freertos.org/Documentation/01-FreeRTOS-quick-start/01-Beginners-guide/01-RTOS-fundamentals",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方文档，介绍多任务、调度、实时调度等基本概念。",
      "en": "Official FreeRTOS documentation introducing multitasking, scheduling and real-time scheduling."
    }
  },
  "lrn-freertos-quick-start": {
    "title": {
      "zh": "FreeRTOS 内核快速入门指南",
      "en": "FreeRTOS Kernel Quick Start Guide"
    },
    "publisher": {
      "zh": "FreeRTOS（Amazon Web Services）",
      "en": "FreeRTOS (Amazon Web Services)"
    },
    "url": "https://www.freertos.org/Documentation/01-FreeRTOS-quick-start/01-Beginners-guide/02-Quick-start-guide",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "FreeRTOS 官方快速入门指南，说明如何获取演示工程、构建并配置目标硬件。",
      "en": "Official FreeRTOS quick start guide covering demo projects, building and target hardware setup."
    }
  },
  "lrn-st-um1722": {
    "title": {
      "zh": "UM1722：在带 RTOS 的 STM32Cube 上开发应用",
      "en": "UM1722: Developing applications on STM32Cube with RTOS"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/resource/en/user_manual/dm00105262-developing-applications-on-stm32cube-with-rtos-stmicroelectronics.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ST 官方用户手册，说明在 STM32Cube 固件中通过 CMSIS-RTOS 封装使用 FreeRTOS，并给出应用示例；本次仅核对检索摘要，未逐页阅读 PDF。",
      "en": "Official ST user manual explaining FreeRTOS through the CMSIS-RTOS wrapper in STM32Cube firmware with application examples; only search excerpts were checked, not the full PDF."
    }
  },
  "lrn-baylibre-zephyr-migration": {
    "title": {
      "zh": "为什么以及如何从裸机迁移到 Zephyr RTOS？",
      "en": "Why and How to Migrate from Bare Metal to Zephyr RTOS?"
    },
    "publisher": {
      "zh": "BayLibre",
      "en": "BayLibre"
    },
    "url": "https://baylibre.com/blog/why-and-how-to-migrate-from-bare-metal-to-zephyr-rtos/",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "RTOS 服务商技术博客，以 Zephyr 为例给出裸机迁移的理由与步骤；作者有方案背景，属权威二级经验文章。",
      "en": "Technical blog from an RTOS services company giving reasons and steps for migrating from bare metal, using Zephyr as the example; the author has a solution-provider background, so this is authoritative secondary experience."
    }
  },
  "lrn-keshav-paper": {
    "title": {
      "zh": "如何读论文",
      "en": "How to read a paper"
    },
    "publisher": {
      "zh": "ACM SIGCOMM Computer Communication Review",
      "en": "ACM SIGCOMM Computer Communication Review"
    },
    "url": "https://acm-stag.literatumonline.com/doi/10.1145/1273445.1273458",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Keshav 发表于 ACM SIGCOMM CCR 的阅读方法文章，提出三遍法；直接访问返回 403，本次依据检索摘要核对摘要、作者与刊物信息。",
      "en": "Reading-method article by Keshav published in ACM SIGCOMM CCR that proposes the three-pass method; direct access returned 403, so the abstract, author and venue were checked through search excerpts."
    }
  },
  "lrn-plos-ten-rules": {
    "title": {
      "zh": "阅读科学论文的十条简单规则",
      "en": "Ten simple rules for reading a scientific paper"
    },
    "publisher": {
      "zh": "PLOS Computational Biology",
      "en": "PLOS Computational Biology"
    },
    "url": "https://journals.plos.org/ploscompbiol/article?id=10.1371/journal.pcbi.1008032",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "同行评议期刊的编辑部文章（Carey、Steiner、Petri，2020），给出主动阅读的十条经验规则。",
      "en": "Editorial article in a peer-reviewed journal (Carey, Steiner and Petri, 2020) offering ten experience-based rules for active reading."
    }
  },
  "lrn-ieee-standards-made": {
    "title": {
      "zh": "标准是如何制定的？",
      "en": "How are Standards Developed?"
    },
    "publisher": {
      "zh": "IEEE 标准协会",
      "en": "IEEE Standards Association"
    },
    "url": "https://standards-dev21.ieee.org/beyond-standards/how-standards-are-made/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE SA 官方说明文章，介绍标准制定与维护流程，并解释 shall 表示强制要求、should 表示建议。",
      "en": "Official IEEE SA explainer on the standards process and maintenance, explaining that shall denotes a mandatory requirement and should a recommendation."
    }
  },
  "lrn-iso-house-style": {
    "title": {
      "zh": "ISO 内部体例",
      "en": "ISO House Style"
    },
    "publisher": {
      "zh": "国际标准化组织",
      "en": "International Organization for Standardization"
    },
    "url": "https://www.iso.org/ISO-house-style.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "ISO 官方起草体例指南，说明标准中 shall 用于要求、must 用于外部约束；直接访问返回 403，本次依据检索摘要核对。",
      "en": "Official ISO drafting style guidance stating that shall expresses requirements and must external constraints; direct access returned 403, so it was checked via search excerpts."
    }
  },
  "lrn-gartner-mq-methodology": {
    "title": {
      "zh": "Gartner 魔力象限如何评估市场与厂商",
      "en": "How Markets and Vendors Are Evaluated in Gartner Magic Quadrants"
    },
    "publisher": {
      "zh": "Gartner",
      "en": "Gartner"
    },
    "url": "https://emt.gartnerweb.com/en/research/magic-quadrant/evaluate-markets-vendors-mq",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Gartner 官方方法说明页，称魔力象限按加权评估标准及“执行能力”“愿景完整性”两个维度评估厂商；直接访问返回 403，本次依据检索摘要核对。",
      "en": "Official Gartner methodology page saying Magic Quadrants evaluate vendors using weighted criteria across Ability to Execute and Completeness of Vision; direct access returned 403, so it was checked via search excerpts."
    }
  },
  "lrn-pew-survey-faq": {
    "title": {
      "zh": "常见问题：美国调查",
      "en": "Frequently Asked Questions: U.S. Surveys"
    },
    "publisher": {
      "zh": "皮尤研究中心",
      "en": "Pew Research Center"
    },
    "url": "https://www.pewresearch.org/u-s-surveys/frequently-asked-questions/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Pew 官方方法说明页，解释随机抽样与加权如何用于提高样本代表性；页面正文被截断，本次依据检索摘要核对。",
      "en": "Official Pew methodology FAQ explaining how random sampling and weighting are used to improve sample representativeness; the page body was truncated, so it was checked via search excerpts."
    }
  },
  "lrn-harvard-resume": {
    "title": {
      "zh": "哈佛学院：打造有力简历的指南",
      "en": "Harvard College Guide to Creating a Strong Resume"
    },
    "publisher": {
      "zh": "哈佛大学文理学院 Mignone 职业成功中心",
      "en": "Harvard FAS Mignone Center for Career Success"
    },
    "url": "https://careerservices.fas.harvard.edu/resources/create-a-strong-resume/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "高校职业中心官方指南，建议针对职位定制简历，语言具体、主动、以事实和量化结果为导向，并避免只列职责。",
      "en": "Official university career-center guide advising job-specific resumes with specific, active, fact-based and quantified language rather than mere duties."
    }
  },
  "lrn-mit-capd-skills": {
    "title": {
      "zh": "简历：如何描述你的技能",
      "en": "Resumes: Writing about your skills"
    },
    "publisher": {
      "zh": "麻省理工学院职业咨询与发展中心",
      "en": "MIT Career Advising & Professional Development"
    },
    "url": "https://capd.mit.edu/resources/resumes-writing-about-your-skills/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MIT 职业中心官方页面，建议用金额、百分比变化或工作规模量化影响，用简短要点呈现经历并避免第一人称代词。",
      "en": "Official MIT career-center page advising quantification through money, percentage change or scale, short bullet points and no first-person pronouns."
    }
  },
  "lrn-mit-capd-interviewing": {
    "title": {
      "zh": "职业工具包：面试",
      "en": "Career toolkit: Interviewing"
    },
    "publisher": {
      "zh": "麻省理工学院职业咨询与发展中心",
      "en": "MIT Career Advising & Professional Development"
    },
    "url": "https://capd.mit.edu/resources/career-toolkit-interviewing/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MIT 职业中心官方资源，介绍行为面试的 STAR 回答结构与面试准备；本次核对页面说明文字。",
      "en": "Official MIT career-center resource describing the STAR structure for behavioral interviews and interview preparation; the page description was checked."
    }
  },
  "lrn-uga-star": {
    "title": {
      "zh": "赢得面试",
      "en": "Acing the Interview"
    },
    "publisher": {
      "zh": "佐治亚大学职业中心",
      "en": "University of Georgia Career Center"
    },
    "url": "https://career.uga.edu/acing_the_interview",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "高校职业中心官方页面，逐项解释 STAR 的情境、任务、行动、结果，并强调用“我”说明个人贡献。",
      "en": "Official university career-center page explaining Situation, Task, Action and Result in STAR and stressing that the candidate should describe personal contributions."
    }
  },
  "ient-arm-about": {
    "title": {
      "zh": "关于 Arm：公司价值与历史",
      "en": "About Arm: company value and history"
    },
    "publisher": {
      "zh": "Arm 控股公司",
      "en": "Arm Holdings plc"
    },
    "url": "https://www.arm.com/company",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方网站，介绍其作为半导体 IP 公司的定位与授权模式；本次抓取成功。",
      "en": "Arm's official company page describing its position as a semiconductor IP company and its licensing model; fetched successfully."
    }
  },
  "ient-arm-20f-2025": {
    "title": {
      "zh": "Arm 控股公司 2025 财年年报（Form 20-F，截至 2025 年 3 月 31 日）",
      "en": "Arm Holdings plc Annual Report and Form 20-F for the fiscal year ended 31 March 2025"
    },
    "publisher": {
      "zh": "Arm 控股公司",
      "en": "Arm Holdings plc"
    },
    "url": "https://investors.arm.com/static-files/24a81e4d-6457-42f6-884d-fb44a544d4a7",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年度报告，说明许可费加按芯片版税的模式，以及 2025 财年许可收入与版税收入的构成；本次检索可见，直接抓取被站点拒绝。",
      "en": "Official annual report describing the licence-fee plus per-chip royalty model and the mix of licence and royalty revenue in fiscal 2025; visible in search results, direct fetch was refused by the site."
    }
  },
  "ient-tsmc-ar2025": {
    "title": {
      "zh": "台积电 2025 年年报",
      "en": "TSMC 2025 Annual Report"
    },
    "publisher": {
      "zh": "台湾积体电路制造公司（台积电）",
      "en": "Taiwan Semiconductor Manufacturing Company (TSMC)"
    },
    "url": "https://investor.tsmc.com/static/annualReports/2025/english/index.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年报网站；“About TSMC”说明其纯代工模式：不设计、不制造、不销售自有品牌半导体产品，以免与客户竞争；本次抓取成功。",
      "en": "Official annual report website; its About TSMC section explains the pure-play foundry model: it does not design, manufacture or market semiconductor products under its own name, so it does not compete with customers; fetched successfully."
    }
  },
  "ient-synopsys-about": {
    "title": {
      "zh": "关于新思科技",
      "en": "About Us"
    },
    "publisher": {
      "zh": "新思科技",
      "en": "Synopsys, Inc."
    },
    "url": "https://www.synopsys.com/company.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官网展示其 EDA（设计、验证、签核）与半导体 IP（接口、基础、安全 IP 等）产品线；本次抓取成功。",
      "en": "Official site showing its EDA product lines for design, verification and signoff and its semiconductor IP portfolio, including interface, foundation and security IP; fetched successfully."
    }
  },
  "ient-ase-about": {
    "title": {
      "zh": "关于日月光投资控股",
      "en": "About ASE Technology Holding"
    },
    "publisher": {
      "zh": "日月光投资控股",
      "en": "ASE Technology Holding Co., Ltd."
    },
    "url": "https://www.aseglobal.com/about/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官网介绍 IC 封装（倒装、打线、晶圆级、系统级封装）、IC 测试与系统组装业务；本次抓取成功。",
      "en": "Official site describing its IC packaging (flip-chip, wire bonding, wafer-level and system-in-package), IC testing and system assembly services; fetched successfully."
    }
  },
  "ient-st-ar2024": {
    "title": {
      "zh": "意法半导体 2024 年年报（截至 2024 年 12 月 31 日）",
      "en": "STMicroelectronics 2024 Annual Report for the financial year ended 31 December 2024"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics N.V."
    },
    "url": "https://investors.st.com/static-files/243b8a9d-f115-44f6-a3ee-214dae5cb594",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年报，称 ST 以 IDM 模式运营，兼有自有制造与选定外部伙伴，并单列微控制器（MCU）报告分部；本次检索可见，直接抓取被站点拒绝。",
      "en": "Official annual report stating that ST operates as an IDM with both in-house manufacturing and selected external partners, and separately reporting a microcontrollers (MCU) segment; visible in search results, direct fetch was refused by the site."
    }
  },
  "ient-st-20f-2025": {
    "title": {
      "zh": "意法半导体 2025 财年年度报告（Form 20-F，截至 2025 年 12 月 31 日）",
      "en": "STMicroelectronics Annual Report on Form 20-F for the fiscal year ended 31 December 2025"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics N.V."
    },
    "url": "https://www.sec.gov/Archives/edgar/data/932787/000093278726000009/stm-20251231.htm",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEC 存档的 2025 年 20-F，披露两个产品组下的四个报告分部：模拟、MEMS 与传感器（AM&S），功率与分立器件（P&D），嵌入式处理（EMP），射频与光通信（RF&OC）。",
      "en": "2025 Form 20-F archived by the SEC, disclosing four reportable segments under two product groups: Analog, MEMS and Sensors (AM&S); Power and Discrete (P&D); Embedded Processing (EMP); and RF and Optical Communications (RF&OC)."
    }
  },
  "ient-sia-supply-chain": {
    "title": {
      "zh": "理解美国半导体供应链中的依赖关系",
      "en": "Understanding Dependencies in the U.S. Semiconductor Supply Chain"
    },
    "publisher": {
      "zh": "美国半导体行业协会（SIA）",
      "en": "Semiconductor Industry Association (SIA)"
    },
    "url": "https://www.semiconductors.org/understanding-dependencies-in-the-u-s-semiconductor-supply-chain/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "行业协会 2026 年 10 月发布的原始研究报告：半导体供应链多层次且地理分散，制造一颗芯片需要数月，并依赖多层供应商提供的材料、设备与零部件；本次抓取成功。",
      "en": "Original October 2026 industry-association research report: the semiconductor supply chain is multi-tiered and geographically dispersed, chip manufacturing takes months and relies on materials, equipment and components from several supplier layers; fetched successfully."
    }
  },
  "ient-quectel-brochure": {
    "title": {
      "zh": "移远通信产品手册 V8.5",
      "en": "Quectel Product Brochure V8.5"
    },
    "publisher": {
      "zh": "移远通信",
      "en": "Quectel Wireless Solutions"
    },
    "url": "https://www.quectel.com/content/uploads/2025/12/Quectel_Product_Brochure_V8.5.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品手册，介绍蜂窝、GNSS、卫星、Wi-Fi 与蓝牙模组、天线及相关服务；本次检索可见。",
      "en": "Official product brochure covering cellular, GNSS, satellite, Wi-Fi and Bluetooth modules, antennas and related services; visible in search results."
    }
  },
  "ient-ublox-about": {
    "title": {
      "zh": "关于 u-blox",
      "en": "About u-blox"
    },
    "publisher": {
      "zh": "u-blox",
      "en": "u-blox AG"
    },
    "url": "https://www.u-blox.com/en/about",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官网介绍其定位与短距离通信技术，以及面向汽车、工业与消费市场的无线通信模组；本次检索可见。",
      "en": "Official page describing its positioning and short-range communication technologies and wireless communication modules for automotive, industrial and consumer markets; visible in search results."
    }
  },
  "ient-st-stm32": {
    "title": {
      "zh": "STM32 微控制器（MCU）",
      "en": "STM32 Microcontrollers (MCUs)"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics N.V."
    },
    "url": "https://www.st.com/en/microcontrollers-microprocessors/stm32-32-bit-arm-cortex-mcus.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 STM32 产品与开发者门户，列出 STM32CubeMX、STM32CubeIDE、STM32CubeProgrammer 等软件工具；本次抓取成功。",
      "en": "Official STM32 product and developer portal listing software tools such as STM32CubeMX, STM32CubeIDE and STM32CubeProgrammer; fetched successfully."
    }
  },
  "ient-nxp-ar2024": {
    "title": {
      "zh": "恩智浦半导体 2024 年年报（截至 2024 年 12 月 31 日）",
      "en": "NXP Semiconductors 2024 Annual Report for the financial year ended 31 December 2024"
    },
    "publisher": {
      "zh": "恩智浦半导体",
      "en": "NXP Semiconductors N.V."
    },
    "url": "https://investors.nxp.com/static-files/c729f7f1-8951-4a68-9fd8-9a08630ec0f6",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年报，称公司有四个终端市场：汽车、工业与物联网、移动、通信基础设施及其他；并介绍 40 余年的 MCU 产品线（S32K、MCX、Kinetis、LPC 等）；本次检索可见。",
      "en": "Official annual report naming four end markets (Automotive, Industrial & IoT, Mobile, Communication Infrastructure & Other) and describing more than 40 years of MCU solutions including S32K, MCX, Kinetis and LPC; visible in search results."
    }
  },
  "ient-nxp-s32k3": {
    "title": {
      "zh": "S32K3 汽车通用微控制器",
      "en": "S32K3 Microcontrollers for Automotive General Purpose"
    },
    "publisher": {
      "zh": "恩智浦半导体",
      "en": "NXP Semiconductors N.V."
    },
    "url": "https://www.nxp.com/products/S32K3",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：32 位 Arm Cortex-M7 车规 MCU，支持单核、多核或锁步配置、ISO 26262 ASIL D、硬件安全引擎，面向区域控制器与电池管理等；本次抓取成功。",
      "en": "Official product page: 32-bit Arm Cortex-M7 automotive MCUs with single, dual or lockstep cores, ISO 26262 ASIL D support and a hardware security engine, used in zone controllers and battery management; fetched successfully."
    }
  },
  "ient-nxp-s32g2": {
    "title": {
      "zh": "S32G2 车载网络处理器",
      "en": "S32G2 Processors for Vehicle Networking"
    },
    "publisher": {
      "zh": "恩智浦半导体",
      "en": "NXP Semiconductors N.V."
    },
    "url": "https://www.nxp.com/products/S32G2",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：S32G2 车载网络处理器提供 ASIL D 安全、硬件安全与实时及应用处理，面向服务型网关、域控制器、区域处理器等；本次检索可见。",
      "en": "Official product page: S32G2 vehicle network processors combine ASIL D safety, hardware security and real-time and application processing for service-oriented gateways, domain controllers and zonal processors; visible in search results."
    }
  },
  "ient-ti-10k-2024": {
    "title": {
      "zh": "德州仪器 2024 财年 Form 10-K（截至 2024 年 12 月 31 日）",
      "en": "Texas Instruments Form 10-K for the fiscal year ended 31 December 2024"
    },
    "publisher": {
      "zh": "德州仪器",
      "en": "Texas Instruments Incorporated"
    },
    "url": "https://investor.ti.com/static-files/d261088e-30f3-4ba3-8521-4e5059fcaf7d",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 10-K：嵌入式处理产品是许多电子设备的“数字大脑”，从低成本微控制器到电机控制等专用器件，主要用于工业与汽车；财报分部为模拟、嵌入式处理及其他；本次检索可见。",
      "en": "Official Form 10-K: Embedded Processing products are the digital brains of many electronic devices, ranging from low-cost microcontrollers to specialised devices such as motor control and used mainly in industrial and automotive markets; reportable segments are Analog, Embedded Processing and Other; visible in search results."
    }
  },
  "ient-ti-mcu": {
    "title": {
      "zh": "微控制器（MCU）与处理器",
      "en": "Microcontrollers (MCUs) & processors"
    },
    "publisher": {
      "zh": "德州仪器",
      "en": "Texas Instruments Incorporated"
    },
    "url": "https://www.ti.com/en-us/product-category/microcontrollers-processors",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：提供 Arm 与 TI 内核的通用 MCU、处理器，强调内部制造能力、开源 RTOS 参与和软件工具生态；本次抓取成功。",
      "en": "Official product page offering general-purpose Arm and TI-core MCUs and processors, and emphasising internal manufacturing, open-source RTOS involvement and its software tool ecosystem; fetched successfully."
    }
  },
  "ient-microchip-10k-2025": {
    "title": {
      "zh": "微芯科技 2025 财年 Form 10-K（截至 2025 年 3 月 31 日）",
      "en": "Microchip Technology Form 10-K for the fiscal year ended 31 March 2025"
    },
    "publisher": {
      "zh": "微芯科技",
      "en": "Microchip Technology Inc."
    },
    "url": "https://www.sec.gov/Archives/edgar/data/827054/000082705425000077/mchp-20250331.htm",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEC 存档的 10-K：2025 财年混合信号微控制器及配套开发系统约占净销售额的 51.1%；公司同时经营模拟、FPGA、存储等产品；本次检索可见。",
      "en": "SEC-archived Form 10-K: mixed-signal microcontrollers and associated application development systems were about 51.1% of net sales in fiscal 2025; the company also sells analog, FPGA and memory products; visible in search results."
    }
  },
  "ient-microchip-mcu-brochure": {
    "title": {
      "zh": "微控制器、数字信号控制器与微处理器产品概览",
      "en": "Microcontrollers, Digital Signal Controllers and Microprocessors"
    },
    "publisher": {
      "zh": "微芯科技",
      "en": "Microchip Technology Inc."
    },
    "url": "https://ww1.microchip.com/downloads/en/DeviceDoc/00001381G.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品概览，列出 PIC、AVR、PIC24、dsPIC33、PIC32、SAM MCU 及 MPU 等产品系列；本次检索可见。",
      "en": "Official product overview listing PIC, AVR, PIC24, dsPIC33, PIC32 and SAM MCUs and MPUs; visible in search results."
    }
  },
  "ient-infineon-ar2025": {
    "title": {
      "zh": "英飞凌 2025 财年年报（截至 2025 年 9 月 30 日）",
      "en": "Infineon Annual Report 2025 (fiscal year ended 30 September 2025)"
    },
    "publisher": {
      "zh": "英飞凌科技",
      "en": "Infineon Technologies AG"
    },
    "url": "https://www.infineon.com/row/public/documents/corporate/investors/annual-reports/2025/2025-annual-report-v01-00-en.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年报，按汽车、绿色工业电源、电源与传感器系统、互联安全系统四个分部披露；财年截至 9 月 30 日；本次检索可见。",
      "en": "Official annual report reporting four segments: Automotive, Green Industrial Power, Power & Sensor Systems and Connected Secure Systems; fiscal year ends 30 September; visible in search results."
    }
  },
  "ient-infineon-aurix": {
    "title": {
      "zh": "AURIX TriCore 微控制器",
      "en": "AURIX TriCore MCUs"
    },
    "publisher": {
      "zh": "英飞凌科技",
      "en": "Infineon Technologies AG"
    },
    "url": "https://www.infineon.com/products/microcontroller/32-bit-tricore",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 AURIX TriCore 32 位 MCU 产品页，产品组合分 TC2x、TC3x、TC4x 三代；本次抓取成功。",
      "en": "Official AURIX TriCore 32-bit MCU product page covering the TC2x, TC3x and TC4x generations; fetched successfully."
    }
  },
  "ient-infineon-agm2026": {
    "title": {
      "zh": "英飞凌 2026 年年度股东大会讲话（Sven Schneider 博士）",
      "en": "Infineon Annual General Meeting 2026, speech of Dr. Sven Schneider"
    },
    "publisher": {
      "zh": "英飞凌科技",
      "en": "Infineon Technologies AG"
    },
    "url": "https://www.infineon.com/assets/row/public/documents/corporate/press/2026/hv-2026-schneider-en.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "公司 2026 年股东大会讲话，引用 Omdia 数据称其全球 MCU 市场份额升至 21.4%、汽车 MCU 份额为 32%；这是公司对第三方数据的引用，本文未核对 Omdia 原报告；本次检索可见。",
      "en": "Company speech at its 2026 annual general meeting citing Omdia data that its global MCU share rose to 21.4% and its automotive MCU share reached 32%; a company citation of third-party data, not checked against the original Omdia report; visible in search results."
    }
  },
  "ient-renesas-ar2024": {
    "title": {
      "zh": "瑞萨电子 2024 年年度证券报告",
      "en": "Renesas Electronics Annual Securities Report 2024"
    },
    "publisher": {
      "zh": "瑞萨电子",
      "en": "Renesas Electronics Corporation"
    },
    "url": "https://www.renesas.com/en/document/rep/annual-securities-report-2024?r=1255491",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年度证券报告，说明其业务分为汽车与工业/基础设施/物联网，汽车业务涵盖汽车控制与汽车信息，供应 MCU、SoC 等；本次检索可见。",
      "en": "Official annual securities report describing Automotive and Industrial/Infrastructure/IoT businesses; Automotive covers automotive control and automotive information and supplies MCUs, SoCs and other devices; visible in search results."
    }
  },
  "ient-renesas-rh850": {
    "title": {
      "zh": "RH850/F1KM-S4 高端汽车微控制器",
      "en": "RH850/F1KM-S4 High-end Automotive Microcontrollers"
    },
    "publisher": {
      "zh": "瑞萨电子",
      "en": "Renesas Electronics Corporation"
    },
    "url": "https://www.renesas.com/en/products/rh850-f1km-s4",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：面向车身、网关等应用的 RH850 汽车 MCU；同页列出 RA、RX、RL78、RH850 等 MCU/MPU 支持系列；本次检索可见。",
      "en": "Official product page: RH850 automotive MCUs for body, gateway and related applications; the same page lists RA, RX, RL78, RH850 and other supported MCU/MPU series; visible in search results."
    }
  },
  "ient-espressif-about": {
    "title": {
      "zh": "关于乐鑫：我们是谁",
      "en": "About Espressif: Who We Are"
    },
    "publisher": {
      "zh": "乐鑫信息科技",
      "en": "Espressif Systems"
    },
    "url": "https://www.espressif.com/en/company/about-espressif",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官网介绍其面向物联网与边缘 AI 的芯片、软件平台，强调计算与连接集成及开源社区；本次检索可见。",
      "en": "Official page describing its IoT and edge-AI chips and software platforms, emphasising integration of compute and connectivity and its open-source community; visible in search results."
    }
  },
  "ient-gigadevice-hq": {
    "title": {
      "zh": "兆易创新在新加坡设立全球总部（含公司简介）",
      "en": "GigaDevice Opens Singapore Headquarters (with company profile)"
    },
    "publisher": {
      "zh": "兆易创新",
      "en": "GigaDevice Semiconductor Inc."
    },
    "url": "https://gigadevice.com/about/news-and-event/news/gigadevice-anchors-global-headquarters-in-singapore-to-power-synergy-and-impact",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方新闻的公司简介称其为 fabless 供应商，产品线包括 Flash 存储、MCU、传感器与模拟芯片；本次检索可见。",
      "en": "Company profile in an official news release describes GigaDevice as a fabless supplier with product lines in Flash memory, MCUs, sensors and analog chips; visible in search results."
    }
  },
  "ient-gigadevice-news": {
    "title": {
      "zh": "兆易创新推出 GD32F503/505 系列高性能 MCU",
      "en": "GigaDevice Launches GD32F503/505 High-Performance MCU Series"
    },
    "publisher": {
      "zh": "兆易创新",
      "en": "GigaDevice Semiconductor Inc."
    },
    "url": "https://www.gigadevice.com/about/news-and-event/news/gigadevice-launches-gd32f503-505-mcu",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方新闻，发布 GD32F503/505 系列 MCU，面向数字电源、工业自动化、电机控制等应用，显示 GD32 是其 MCU 产品线名称；本次检索可见。",
      "en": "Official news release for the GD32F503/505 MCU series for digital power, industrial automation and motor control, showing GD32 as its MCU product line name; visible in search results."
    }
  },
  "ient-nordic-nrf52": {
    "title": {
      "zh": "nRF52 系列 SoC 产品简介",
      "en": "nRF52 Series SoC Product Brief"
    },
    "publisher": {
      "zh": "Nordic Semiconductor",
      "en": "Nordic Semiconductor ASA"
    },
    "url": "https://infocenter.nordicsemi.com/pdf/nRF52_Series_PB_v3.0.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品简介：nRF52 系列是多协议蓝牙 5 SoC，支持 ANT、802.15.4 与 2.4GHz 专有协议；本次检索可见。",
      "en": "Official product brief: the nRF52 series consists of multiprotocol Bluetooth 5 SoCs supporting ANT, 802.15.4 and 2.4 GHz proprietary protocols; visible in search results."
    }
  },
  "ient-qualcomm-10k-2025": {
    "title": {
      "zh": "高通 2025 财年 Form 10-K（截至 2025 年 9 月 28 日）",
      "en": "Qualcomm Form 10-K for the fiscal year ended 28 September 2025"
    },
    "publisher": {
      "zh": "高通",
      "en": "Qualcomm Incorporated"
    },
    "url": "https://www.sec.gov/Archives/edgar/data/804328/000080432825000085/qcom-20250928.htm",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 10-K：QCT 收入主要来自骁龙（Snapdragon）与龙翼（Dragonwing）平台的处理器和调制解调器；2025 财年 QCT 收入增长主要来自手机、物联网与汽车；本次检索可见。",
      "en": "Official Form 10-K: QCT revenue mostly comes from Snapdragon and Dragonwing platforms, including processors and modems; fiscal 2025 QCT growth was driven by handsets, IoT and automotive; visible in search results."
    }
  },
  "ient-mediatek-ar2025": {
    "title": {
      "zh": "联发科 2025 年年报",
      "en": "MediaTek 2025 Annual Report"
    },
    "publisher": {
      "zh": "联发科",
      "en": "MediaTek Inc."
    },
    "url": "https://www.mediatek.com/hubfs/728015/MediaTek%20Assets/Pdfs/Annual%20Reports/2025-English-Annual-Report.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 2025 年年报（2026 年 2 月 28 日）：天玑 9500 为 3nm 旗舰 SoC，集成全大核 CPU、GPU 与 NPU；智能边缘平台业务增长，并提到与 NVIDIA 共同设计的 GB10 Grace Blackwell 超级芯片；本次检索可见。",
      "en": "Official 2025 annual report dated 28 February 2026: Dimensity 9500 is a 3nm flagship SoC integrating all-big-core CPU, GPU and NPU; Smart Edge Platforms grew, and the NVIDIA co-designed GB10 Grace Blackwell superchip is mentioned; visible in search results."
    }
  },
  "ient-apple-m4-newsroom": {
    "title": {
      "zh": "Apple 推出 M4 Pro 与 M4 Max",
      "en": "Apple introduces M4 Pro and M4 Max"
    },
    "publisher": {
      "zh": "苹果公司",
      "en": "Apple Inc."
    },
    "url": "https://www.apple.com/my/newsroom/2024/10/apple-introduces-m4-pro-m4-max/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Apple 2024 年 10 月 30 日新闻稿：M4、M4 Pro、M4 Max 采用第二代 3 纳米工艺，用于 Mac，并集成 CPU、GPU 与神经网络引擎；本次抓取成功。",
      "en": "Apple press release of 30 October 2024: M4, M4 Pro and M4 Max use second-generation 3-nanometre technology, are used in the Mac and integrate CPU, GPU and Neural Engine; fetched successfully."
    }
  },
  "ient-samsung-exynos": {
    "title": {
      "zh": "Exynos 移动处理器",
      "en": "Exynos Mobile Processor"
    },
    "publisher": {
      "zh": "三星电子",
      "en": "Samsung Electronics"
    },
    "url": "https://semiconductor.samsung.com/processor/mobile-processor/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面解释 Exynos 等手机处理器为何称为 SoC，并提到 CPU、GPU、图像信号处理器（ISP）与神经网络处理器（NPU）；本次抓取成功。",
      "en": "Official page explaining why mobile processors such as Exynos are called SoCs, and mentioning CPU, GPU, image signal processor (ISP) and neural processing unit (NPU); fetched successfully."
    }
  },
  "ient-nvidia-jetson": {
    "title": {
      "zh": "NVIDIA Jetson：边缘 AI 模块与开发者套件",
      "en": "NVIDIA Jetson: Edge AI Modules and Developer Kits"
    },
    "publisher": {
      "zh": "英伟达",
      "en": "NVIDIA Corporation"
    },
    "url": "https://www.nvidia.com/en-us/autonomous-machines/embedded-systems/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：Jetson 是面向机器人与边缘 AI 的紧凑型嵌入式计算平台，由 JetPack SDK 支持，产品包括 Orin、Thor 等系列；本次抓取成功。",
      "en": "Official page: Jetson is a line of compact embedded computers for robotics and edge AI, supported by the JetPack SDK, with series including Orin and Thor; fetched successfully."
    }
  },
  "ient-nvidia-invehicle": {
    "title": {
      "zh": "面向自动驾驶车辆的车载计算",
      "en": "In-Vehicle Computing for Autonomous Vehicles"
    },
    "publisher": {
      "zh": "英伟达",
      "en": "NVIDIA Corporation"
    },
    "url": "https://www.nvidia.com/en-gb/solutions/autonomous-vehicles/in-vehicle-computing/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：DRIVE Hyperion 平台在一张计算板上搭载两颗 DRIVE AGX Thor SoC；Thor 面向 L2+ 到完全自动驾驶，强调 ASIL-D 合规与冗余；本次检索可见。",
      "en": "Official page: the DRIVE Hyperion platform carries two DRIVE AGX Thor SoCs on one board; Thor targets Level 2+ to fully autonomous driving and emphasises ASIL-D compliance and redundancy; visible in search results."
    }
  },
  "ient-qualcomm-ride": {
    "title": {
      "zh": "Snapdragon Ride：帮助车企扩展 ADAS 业务的基础平台（白皮书，2025 年 8 月）",
      "en": "Snapdragon Ride: A foundational platform for automakers to scale with the ADAS market (whitepaper, August 2025)"
    },
    "publisher": {
      "zh": "高通",
      "en": "Qualcomm Technologies, Inc."
    },
    "url": "https://www.qualcomm.com/content/dam/qcomm-martech/dm-assets/documents/Snapdragon-Ride-GLOBAL-whitepaper.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方白皮书：骁龙数字底盘提供 SoC、软件、工具与连接服务，包含 Snapdragon Ride（ADAS）等平台；本次检索可见。",
      "en": "Official whitepaper: the Snapdragon Digital Chassis provides SoCs, software, tools and connected services, including the Snapdragon Ride platform for ADAS; visible in search results."
    }
  },
  "ient-mobileye-eyeq": {
    "title": {
      "zh": "EyeQ 的演进",
      "en": "The Evolution of EyeQ"
    },
    "publisher": {
      "zh": "Mobileye",
      "en": "Mobileye Global Inc."
    },
    "url": "https://www.mobileye.com/technology/eyeq-chip/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：EyeQ 系列 SoC 面向从 ADAS 到全自动驾驶的车规应用，集成专用硬件、软件与 AI 加速；本次检索可见。",
      "en": "Official page: the EyeQ family of SoCs targets automotive applications from ADAS to full autonomy and integrates dedicated hardware, software and AI acceleration; visible in search results."
    }
  },
  "ient-renesas-rcar-v4h": {
    "title": {
      "zh": "R-Car V4H 汽车 SoC",
      "en": "R-Car V4H Automotive SoC"
    },
    "publisher": {
      "zh": "瑞萨电子",
      "en": "Renesas Electronics Corporation"
    },
    "url": "https://www.renesas.com/en/products/r-car-v4h",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：R-Car V4H 面向 ADAS 与自动驾驶系统的中央处理，强调低功耗深度学习；本次检索可见。",
      "en": "Official product page: R-Car V4H is tailored for central processing in ADAS and automated driving systems and emphasises low-power deep learning; visible in search results."
    }
  },
  "ient-nxp-imx95": {
    "title": {
      "zh": "i.MX 95 应用处理器系列",
      "en": "i.MX 95 Applications Processor Family"
    },
    "publisher": {
      "zh": "恩智浦半导体",
      "en": "NXP Semiconductors N.V."
    },
    "url": "https://www.nxp.com/products/i.MX95",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：面向工业、医疗、车载边缘、网络等应用的安全低功耗边缘计算平台，集成 eIQ Neutron NPU，并支持 IEC 61508 与 ISO 26262 SIL 2/ASIL-B 功能安全；本次抓取成功。",
      "en": "Official product page: a secure, low-power edge computing platform for industrial, medical, automotive edge and network applications, with an eIQ Neutron NPU and support for IEC 61508 and ISO 26262 SIL 2/ASIL-B functional safety; fetched successfully."
    }
  },
  "ient-rockchip-news": {
    "title": {
      "zh": "CES 2026：瑞芯微以 AI 驱动多场景 IoT 升级",
      "en": "CES 2026: Rockchip Drives Multi-Scenario IoT Upgrades with AI"
    },
    "publisher": {
      "zh": "瑞芯微电子",
      "en": "Rockchip Electronics Co., Ltd."
    },
    "url": "https://www.rock-chips.com/a/cn/news/rockchip/2026/0116/2135.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "公司官方新闻，展示基于 RK3588 等芯片的 AIoT 方案，覆盖智能家居、家庭娱乐、工业等场景；本次检索可见。",
      "en": "Official company news showcasing AIoT solutions based on chips such as the RK3588 for smart home, home entertainment and industrial scenarios; visible in search results."
    }
  },
  "ient-bosch-mobility": {
    "title": {
      "zh": "博世移动出行事业部门：公司",
      "en": "Bosch Mobility company sector: Company"
    },
    "publisher": {
      "zh": "博世",
      "en": "Robert Bosch GmbH"
    },
    "url": "https://www.bosch-mobility.com/en/company/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：博世 Mobility 将能力组织为能源、ADAS、运动、软件、服务与计算等主题，覆盖制动、转向、动力总成、信息娱乐、传感器与软件等方案；本次抓取成功。",
      "en": "Official page: Bosch Mobility organises its capabilities around Energy, ADAS, Motion, Software, Service and Compute, with solutions spanning braking, steering, powertrain, infotainment, sensors and software; fetched successfully."
    }
  },
  "ient-zf-quickfacts": {
    "title": {
      "zh": "采埃孚集团概览",
      "en": "ZF Group at a Glance"
    },
    "publisher": {
      "zh": "采埃孚",
      "en": "ZF Friedrichshafen AG"
    },
    "url": "https://press.zf.com/press/zh/quick_facts/quick_facts.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方概览：面向乘用车、商用车与工业技术，提供驱动、电动化、底盘与被动安全系统等产品，服务整车制造商、出行服务商与初创公司；本次检索可见。",
      "en": "Official overview: supplies passenger-car, commercial-vehicle and industrial technology customers with driveline, electrification, chassis and passive safety systems, serving automakers, mobility providers and start-ups; visible in search results."
    }
  },
  "ient-continental-aumovio": {
    "title": {
      "zh": "汽车事业部分拆",
      "en": "Spin-off Automotive Group Sector"
    },
    "publisher": {
      "zh": "大陆集团",
      "en": "Continental AG"
    },
    "url": "https://www.continental.com/en/press/studies-publications/other-publications/spin-off-automotive/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方说明：原汽车事业部于 2025 年 9 月 18 日以 AUMOVIO SE 独立上市，官方强调其在软件等方面的专长；本次检索可见。",
      "en": "Official page: the former Automotive group sector launched as independent AUMOVIO SE on 18 September 2025, with emphasis on its software expertise; visible in search results."
    }
  },
  "ient-magna-about": {
    "title": {
      "zh": "关于麦格纳",
      "en": "About Magna"
    },
    "publisher": {
      "zh": "麦格纳国际",
      "en": "Magna International Inc."
    },
    "url": "https://www.magna.com/company/company-information",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：全球大型汽车供应商之一，在 28 个国家设有生产、产品开发、工程与销售机构；本次检索可见。",
      "en": "Official page: one of the world's largest automotive suppliers, with manufacturing, product development, engineering and sales centres in 28 countries; visible in search results."
    }
  },
  "ient-magna-steyr": {
    "title": {
      "zh": "麦格纳旗下的 Magna Steyr",
      "en": "Magna Steyr"
    },
    "publisher": {
      "zh": "麦格纳国际",
      "en": "Magna International Inc."
    },
    "url": "https://www.magna.com/company/company-information/magna-groups/magna-steyr",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面：提供从系统与模块到整车工程及整车生产的服务，是整车合同制造商，可在同一条生产线生产燃油、插混与纯电车型；本次检索可见。",
      "en": "Official page: services range from systems and modules to complete vehicle engineering and production; as a contract manufacturer it can build conventional, plug-in hybrid and all-electric vehicles on the same line; visible in search results."
    }
  },
  "ient-denso-profile": {
    "title": {
      "zh": "电装株式会社：公司信息",
      "en": "DENSO Corporation: Who we are"
    },
    "publisher": {
      "zh": "电装",
      "en": "DENSO Corporation"
    },
    "url": "https://www.denso.com/us-ca/en/about-us/corporate-info/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方页面，自称受信赖的一级汽车供应商，向整车厂等提供热管理、动力总成、出行、电气化与电子系统；本次检索可见。",
      "en": "Official page describing DENSO as a trusted Tier 1 automotive supplier providing thermal, powertrain, mobility, electrification and electronic systems to automakers and other manufacturers; visible in search results."
    }
  },
  "ient-gm-10k-2024": {
    "title": {
      "zh": "通用汽车 2024 财年 Form 10-K（截至 2024 年 12 月 31 日）",
      "en": "General Motors Form 10-K for the fiscal year ended 31 December 2024"
    },
    "publisher": {
      "zh": "通用汽车",
      "en": "General Motors Company"
    },
    "url": "https://investors.gm.com/static-files/bb036538-2486-4f65-ab98-1d12bea0061a",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 10-K 开篇称公司设计、制造并销售卡车、跨界车、轿车与汽车零部件，并提供软件服务与订阅；本次检索可见。",
      "en": "Official Form 10-K opening statement that GM designs, builds and sells trucks, crossovers, cars and automotive parts and provides software-enabled services and subscriptions; visible in search results."
    }
  },
  "ient-tesla-10k-2024": {
    "title": {
      "zh": "特斯拉 2024 财年 Form 10-K（截至 2024 年 12 月 31 日）",
      "en": "Tesla Form 10-K for the fiscal year ended 31 December 2024"
    },
    "publisher": {
      "zh": "特斯拉",
      "en": "Tesla, Inc."
    },
    "url": "https://ir.tesla.com/_flysystem/s3/sec/000162828025003063/tsla-20241231-gen.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方 10-K：设计、开发、制造、销售与租赁纯电动车及能源产品，强调垂直整合的业务模式，并通常直接向客户销售；本次检索可见。",
      "en": "Official Form 10-K: Tesla designs, develops, manufactures, sells and leases electric vehicles and energy products, emphasises a vertically integrated business model and generally sells directly to customers; visible in search results."
    }
  },
  "ient-vw-ar2024": {
    "title": {
      "zh": "大众汽车集团 2024 年年报",
      "en": "Volkswagen Group Annual Report 2024"
    },
    "publisher": {
      "zh": "大众汽车集团",
      "en": "Volkswagen Group"
    },
    "url": "https://annualreport2024.volkswagen-group.com/_assets/downloads/entire-vw-ar24.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方年报；采购章节描述集团采购组织、跨品牌与地区协同、供应商选择与资格、供应链管理；本次检索可见。",
      "en": "Official annual report; its procurement chapter describes the Group procurement organisation, cross-brand and regional coordination, supplier selection and qualification and supply-chain management; visible in search results."
    }
  },
  "ient-mckinsey-sdv": {
    "title": {
      "zh": "软件和整车电子架构正重新定义汽车行业",
      "en": "Software and vehicle electronics architecture are redefining the automotive industry"
    },
    "publisher": {
      "zh": "麦肯锡",
      "en": "McKinsey & Company"
    },
    "url": "https://www.mckinsey.com.cn/%E8%BD%AF%E4%BB%B6%E5%92%8C%E6%95%B4%E8%BD%A6%E7%94%B5%E5%AD%90%E6%9E%B6%E6%9E%84%E6%AD%A3%E9%87%8D%E6%96%B0%E5%AE%9A%E4%B9%89%E6%B1%BD%E8%BD%A6%E8%A1%8C%E4%B8%9A/",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "咨询机构分析（B 级来源）：软件公司等数字技术企业可能从二、三级供应商成为整车厂的一级供应商，传统汽车电子一级供应商也在进入软件与功能领域；本次抓取成功但正文被截断，相关表述来自检索摘要。",
      "en": "Consultancy analysis (kind B): digital-technology firms such as software companies may move from tier-2/3 suppliers to become Tier 1 suppliers to automakers, while traditional automotive-electronics Tier 1s also move into software and functions; the page fetched but the body was truncated, so the cited wording comes from the search excerpt."
    }
  },
  "ient-investor-10k": {
    "title": {
      "zh": "如何阅读 10-K",
      "en": "How to Read a 10-K"
    },
    "publisher": {
      "zh": "美国证券交易委员会（Investor.gov）",
      "en": "U.S. Securities and Exchange Commission (Investor.gov)"
    },
    "url": "https://www.investor.gov/introduction-investing/getting-started/researching-investments/how-read-10-k",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEC 官方投资者教育指南：10-K 的 Business 一节描述公司主要产品与服务，是了解公司的好起点；10-K 还包含风险因素、管理层讨论与财务报表；本次检索可见。",
      "en": "Official SEC investor-education guide: the Business section describes a company's main products and services and is a good place to start, and the 10-K also covers risk factors, management discussion and financial statements; visible in search results."
    }
  },
  "ient-sec-frm-topic8": {
    "title": {
      "zh": "SEC 财务报告手册：Topic 8 非 GAAP 财务业绩、流动性与净资产指标",
      "en": "SEC Financial Reporting Manual, Topic 8: Non-GAAP Measures of Financial Performance, Liquidity, and Net Worth"
    },
    "publisher": {
      "zh": "美国证券交易委员会",
      "en": "U.S. Securities and Exchange Commission"
    },
    "url": "https://www.sec.gov/about/divisions-offices/division-corporation-finance/financial-reporting-manual/frm-topic-8",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "SEC 工作人员指引，汇总非 GAAP 指标的使用要求及其与 Regulation G、S-K 10(e) 的关系；本次检索可见。",
      "en": "SEC staff guidance summarising the requirements for using non-GAAP measures and their relationship to Regulation G and S-K Item 10(e); visible in search results."
    }
  },
  "ient-renesas-bsr2024": {
    "title": {
      "zh": "瑞萨电子 2024 年业务与可持续发展报告",
      "en": "Renesas 2024 Business and Sustainability Report"
    },
    "publisher": {
      "zh": "瑞萨电子",
      "en": "Renesas Electronics Corporation"
    },
    "url": "https://www.renesas.cn/zh/document/rep/renesas-2024-business-and-sustainability-report",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方报告，同时按业务分部（汽车、IoT）与产品线（MCU 占 41%、SoC 占 14% 等）展示收入结构；本次检索可见。",
      "en": "Official report presenting revenue both by segment (Automotive, IoT) and by product line (MCU 41%, SoC 14% and others); visible in search results."
    }
  }
})

    Object.assign(ENTRIES, {
  "basics/embedded-vs-general": {
    "id": "embedded-vs-general",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 3,
    "summary": {
      "zh": "嵌入式系统与通用计算机都由处理器、存储器和输入输出构成，但设计目标不同：前者为特定任务而生，后者为运行多种软件而设计。这一差别解释了微控制器为何更看重成本、实时性与功耗。",
      "en": "Embedded systems and general-purpose computers both consist of a processor, memory and input/output, but their design goals differ: the former is built for a specific task, the latter to run many kinds of software. That difference explains why microcontrollers emphasise cost, real-time response and power consumption."
    },
    "sections": [
      {
        "id": "definition",
        "title": {
          "zh": "为特定任务而生",
          "en": "Built for a specific task"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Arm 把嵌入式系统定义为运行专门软件、执行特定任务的计算机硬件，例子包括机顶盒、智能卡、路由器、打印机和汽车发动机管理；用户通常只与产品整体交互。相对地，个人电脑这类通用计算机运行广泛的通用软件，并配有键盘、图形显示器等通用人机接口。",
              "en": "Arm defines an embedded system as computer hardware running software dedicated to a specific task, with examples such as set-top boxes, smartcards, routers, printers and engine-management systems; users typically interact only with the product as a whole. A general-purpose computer such as a PC, by contrast, runs a wide range of general software and has general human interfaces such as a keyboard and a graphical display."
            },
            "cites": [
              "bc-arm-cortexa-embedded",
              "bc-britannica-embedded"
            ]
          }
        ]
      },
      {
        "id": "mcu-integration",
        "title": {
          "zh": "一颗芯片就是一台小计算机",
          "en": "One chip, one small computer"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "嵌入式系统常用微控制器（MCU）实现：CPU、Flash、SRAM、定时器、ADC 和通信接口集成在一颗芯片上。以 STM32F103CB 为例，它采用 Arm Cortex-M3 内核，最高运行 72 MHz，片上集成最高 128 KB Flash、20 KB SRAM 以及 USB、CAN 等外设。集成化缩小了体积和成本，也意味着内存与算力通常有限。",
              "en": "Embedded systems are often built around a microcontroller (MCU), which integrates a CPU, Flash, SRAM, timers, ADCs and communication interfaces on one chip. The STM32F103CB, for example, uses an Arm Cortex-M3 core at up to 72 MHz with up to 128 KB of Flash, 20 KB of SRAM and peripherals such as USB and CAN. Integration cuts size and cost, but memory and compute are usually modest."
            },
            "cites": [
              "bc-st-stm32f103"
            ]
          }
        ]
      },
      {
        "id": "comparison",
        "title": {
          "zh": "典型差异",
          "en": "Typical differences"
        },
        "blocks": [
          {
            "type": "table",
            "headers": [
              {
                "zh": "维度",
                "en": "Aspect"
              },
              {
                "zh": "嵌入式系统",
                "en": "Embedded system"
              },
              {
                "zh": "通用计算机",
                "en": "General-purpose computer"
              }
            ],
            "rows": [
              {
                "cells": [
                  {
                    "zh": "设计目标",
                    "en": "Goal"
                  },
                  {
                    "zh": "为特定任务长期运行，功能相对固定",
                    "en": "Run one specific task reliably for a long time, with relatively fixed functions"
                  },
                  {
                    "zh": "运行多种通用软件，面向广泛用途",
                    "en": "Run many kinds of general software for a wide range of uses"
                  }
                ],
                "cites": [
                  "bc-arm-cortexa-embedded"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "硬件",
                    "en": "Hardware"
                  },
                  {
                    "zh": "常以 MCU 单芯片集成 CPU、Flash、SRAM 与外设，资源通常较紧",
                    "en": "Often one MCU integrating CPU, Flash, SRAM and peripherals, with tight resources"
                  },
                  {
                    "zh": "处理器、内存、存储与扩展接口相对独立，可按需升级",
                    "en": "Processor, memory, storage and expansion interfaces are relatively separate and can be upgraded"
                  }
                ],
                "cites": [
                  "bc-st-stm32f103",
                  "bc-arm-cortexa-embedded"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "人机接口",
                    "en": "Human interface"
                  },
                  {
                    "zh": "可没有键盘和显示器，通过传感器、执行器与物理世界交互",
                    "en": "May lack keyboard and display, interacting with the physical world through sensors and actuators"
                  },
                  {
                    "zh": "键盘、图形显示器等通用人机接口",
                    "en": "General human interfaces such as a keyboard and graphical display"
                  }
                ],
                "cites": [
                  "bc-arm-cortexa-embedded",
                  "bc-britannica-embedded"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "优化重点",
                    "en": "Priorities"
                  },
                  {
                    "zh": "成本、功耗、实时性、体积",
                    "en": "Cost, power, real-time response, size"
                  },
                  {
                    "zh": "通用性、性能、可扩展性",
                    "en": "Generality, performance, expandability"
                  }
                ],
                "cites": [
                  "bc-arm-cortexm-table",
                  "bc-britannica-embedded"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "嵌入式与通用计算机的典型差别（特定任务对广泛通用软件、键盘与图形显示等接口）由 Arm 官方程序员指南与 Britannica 词条相互印证。",
          "en": "The typical contrast between embedded and general-purpose computers, a specific task versus a wide range of software and interfaces such as a keyboard and graphical display, is supported by Arm's official programmer's guide and Britannica."
        },
        "cites": [
          "bc-arm-cortexa-embedded",
          "bc-britannica-embedded"
        ]
      },
      {
        "text": {
          "zh": "STM32F103CB 的 72 MHz、128 KB Flash、20 KB SRAM 只是 ST 该型号产品页给出的示例，并非所有 MCU 的共同规格。",
          "en": "The 72 MHz, 128 KB Flash and 20 KB SRAM figures for the STM32F103CB are examples from ST's product page for that part, not common specifications of all MCUs."
        },
        "cites": [
          "bc-st-stm32f103"
        ]
      },
      {
        "text": {
          "zh": "“嵌入式”与“通用”描述的是典型用途，而非严格的技术分类；本文不主张绝对界线。",
          "en": "Embedded and general-purpose describe typical uses rather than a strict technical classification; no absolute boundary is claimed here."
        },
        "cites": []
      }
    ],
    "sources": [
      "bc-arm-cortexa-embedded",
      "bc-britannica-embedded",
      "bc-st-stm32f103",
      "bc-arm-cortexm-table"
    ]
  },
  "basics/realtime-rtos": {
    "id": "realtime-rtos",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "实时系统的正确性不仅取决于计算结果，也取决于能否在截止时间前完成。确定性关注最坏情况下的响应，RTOS 通过优先级调度、时间服务和中断管理帮助满足约束，但 RTOS 本身并不自动保证实时性。",
      "en": "Correctness in a real-time system depends not just on the computed result but on finishing before a deadline. Determinism concerns worst-case response, and an RTOS helps meet constraints through priority scheduling, timing services and interrupt management - yet an RTOS alone does not guarantee real-time behaviour."
    },
    "sections": [
      {
        "id": "deadline",
        "title": {
          "zh": "截止时间才是首要指标",
          "en": "Deadlines come first"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "实时不等于“快”。实时嵌入式系统的事件通常有截止时间，系统必须在此之前响应，调度策略的核心目标就是满足这些期限。",
              "en": "Real time is not simply fast. Events in a real-time embedded system usually have deadlines that the system must meet, and the core goal of its scheduling policy is to satisfy them."
            },
            "cites": [
              "bc-freertos-rtos"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "硬实时要求严格、可预测的时序，错过期限可能导致整个系统失败；软实时允许一定时间窗口和抖动，偶尔超时只会降低服务质量。",
              "en": "A hard real-time system demands strict, predictable timing; a missed deadline can mean total system failure. A soft real-time system allows a timing window and some jitter, so an occasional overrun only degrades service quality."
            },
            "cites": [
              "bc-ms-learn-realtime",
              "bc-freertos-rtos"
            ]
          }
        ]
      },
      {
        "id": "determinism",
        "title": {
          "zh": "确定性：可预测的最坏情况",
          "en": "Determinism: predictable worst cases"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "确定性指响应时间在最坏情况下也有界且可分析，而不是平均速度快。中断延迟通常定义为从中断请求出现到中断服务程序第一条指令开始执行的时间，它影响系统响应外部事件的速度。Arm 指出 Cortex-M 的 M-Profile 架构提供低延迟、高度确定性的运行，并由 NVIC 硬件管理中断嵌套与优先级。",
              "en": "Determinism means response time is bounded and analysable in the worst case, not merely fast on average. Interrupt latency is usually measured from the assertion of an interrupt request to the first instruction of its handler, and it limits how quickly the system can react. Arm says the Cortex-M M-Profile architecture delivers low-latency, highly deterministic operation, with hardware NVIC management of interrupt nesting and priority."
            },
            "cites": [
              "bc-arm-irq-latency",
              "bc-arm-cortexm-table",
              "bc-arm-cortexm4-trm"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "RTOS 的时间基准通常来自周期性定时器中断，即 tick。任务延时和超时等待都以 tick 计数，所以 tick 周期决定了软件定时可表达的最小粒度。",
              "en": "An RTOS normally derives its timebase from a periodic timer interrupt called a tick. Delays and timed waits are counted in ticks, so the tick period sets the finest timing granularity available to software."
            },
            "cites": [
              "bc-freertos-tick"
            ]
          }
        ]
      },
      {
        "id": "rtos-role",
        "title": {
          "zh": "RTOS 的角色",
          "en": "What an RTOS adds"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "任务与调度：应用被拆成带独立栈的任务，严格优先级调度器让最高优先级的就绪任务优先运行，同级任务再分时。",
                  "en": "Tasks and scheduling: the application is split into tasks with their own stacks; a strict-priority scheduler runs the highest-priority ready task first, and equal-priority tasks share the processor."
                },
                "cites": [
                  "bc-aws-freertos-scheduler"
                ]
              },
              {
                "text": {
                  "zh": "同步与通信：队列、信号量和互斥量让任务之间以及中断与任务之间安全地传递数据和事件。",
                  "en": "Synchronisation and communication: queues, semaphores and mutexes let tasks, and interrupts and tasks, exchange data and events safely."
                },
                "cites": [
                  "bc-freertos-rtos"
                ]
              },
              {
                "text": {
                  "zh": "时间服务：以 tick 为统一单位提供延时和带超时的等待，阻塞任务不占用 CPU。",
                  "en": "Timing services: delays and timed waits use ticks as the common unit, and blocked tasks consume no CPU."
                },
                "cites": [
                  "bc-freertos-tick"
                ]
              }
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "若系统没有严格实时需求，裸机主循环可能已经足够；FreeRTOS 文档也指出，即便不需要严格的实时响应，RTOS 仍可带来多种好处。",
              "en": "Where timing is not strict, a bare-metal main loop may be enough; FreeRTOS documentation notes that an RTOS can still bring many benefits even when hard real-time response is unnecessary."
            },
            "cites": [
              "bc-freertos-rtos"
            ]
          }
        ]
      },
      {
        "id": "not-a-guarantee",
        "title": {
          "zh": "RTOS 不自动保证实时性",
          "en": "An RTOS is not a guarantee"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "RTOS 只提供机制，实时性取决于整个系统。过长的中断服务程序、长时间关中断的临界区、不当的优先级设置或不可预测的阻塞，都会拉大最坏响应时间；工程上需结合具体芯片的中断延迟、调度开销和最坏情况执行时间进行分析与测量。",
              "en": "An RTOS provides mechanisms; real-time behaviour depends on the whole system. Long interrupt handlers, critical sections that disable interrupts for too long, poor priority choices or unpredictable blocking can all stretch worst-case response. Engineers must analyse and measure using the chip's interrupt latency, scheduling overhead and worst-case execution times."
            },
            "cites": [
              "bc-arm-irq-latency",
              "bc-freertos-rtos"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "硬/软实时与截止时间的定义由 FreeRTOS 官方文档与 Microsoft Learn 相互印证。",
          "en": "The definitions of hard and soft real time and of deadlines are supported by both official FreeRTOS documentation and Microsoft Learn."
        },
        "cites": [
          "bc-freertos-rtos",
          "bc-ms-learn-realtime"
        ]
      },
      {
        "text": {
          "zh": "中断延迟定义、Cortex-M 的确定性及 NVIC 能力来自 Arm 技术博客、对比表和技术参考手册；这些都是 Arm 自身资料，属厂商视角。",
          "en": "The interrupt-latency definition and Cortex-M determinism and NVIC capabilities come from Arm's technical blog, comparison table and technical reference manual; these are all Arm materials and represent the vendor's perspective."
        },
        "cites": [
          "bc-arm-irq-latency",
          "bc-arm-cortexm-table",
          "bc-arm-cortexm4-trm"
        ]
      },
      {
        "text": {
          "zh": "tick 机制只由 FreeRTOS 文档说明，不同 RTOS 可能不同；AWS 文档站的调度章节与 FreeRTOS 官方文档同属一个项目，不作为独立第二来源。",
          "en": "The tick mechanism is documented only by FreeRTOS here and may differ in other RTOSes; the AWS-hosted scheduler chapter and the FreeRTOS docs belong to the same project and are not treated as an independent second source."
        },
        "cites": [
          "bc-freertos-tick",
          "bc-aws-freertos-scheduler",
          "bc-freertos-rtos"
        ]
      },
      {
        "text": {
          "zh": "“RTOS 不自动保证实时性”是结合中断延迟、临界区与最坏情况分析的工程判断，并非某份文档给出的定量结论。",
          "en": "The statement that an RTOS does not by itself guarantee real-time behaviour is an engineering judgement based on interrupt latency, critical sections and worst-case analysis, not a quantitative result from a single document."
        },
        "cites": []
      }
    ],
    "sources": [
      "bc-freertos-rtos",
      "bc-freertos-tick",
      "bc-aws-freertos-scheduler",
      "bc-ms-learn-realtime",
      "bc-arm-irq-latency",
      "bc-arm-cortexm-table",
      "bc-arm-cortexm4-trm"
    ]
  },
  "chips/core-families": {
    "id": "core-families",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "内核决定指令集、寄存器与中断等基础能力，芯片厂商再围绕它集成存储与外设。Arm Cortex-M 是授权处理器 IP 的代表，RISC-V 是开放标准指令集，AVR 与 MSP430 则体现了厂商自有架构的不同定位。",
      "en": "A core defines an instruction set, registers and interrupt behaviour; chip vendors then build memory and peripherals around it. Arm Cortex-M represents licensed processor IP, RISC-V an open standard instruction set, while AVR and MSP430 illustrate vendor-owned architectures with different niches."
    },
    "sections": [
      {
        "id": "core-vs-chip",
        "title": {
          "zh": "内核与芯片的分工",
          "en": "Core versus chip"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "处理器内核规定指令集架构（ISA）、寄存器、异常与中断模型以及调试基础。以 STM32F103CB 为例，芯片采用 Arm Cortex-M3 内核，再由 ST 集成 Flash、SRAM、定时器和通信接口等模块。因此“Cortex-M”指处理器 IP，“STM32”指围绕该内核构建的具体芯片产品。",
              "en": "A processor core defines the instruction set architecture (ISA), registers, exception and interrupt model and debug foundations. The STM32F103CB, for instance, uses an Arm Cortex-M3 core to which ST adds Flash, SRAM, timers and communication interfaces. Cortex-M therefore names processor IP, while STM32 names a specific chip product built around that core."
            },
            "cites": [
              "bc-st-stm32f103",
              "bc-arm-cortexm-table"
            ]
          }
        ]
      },
      {
        "id": "cortex-m",
        "title": {
          "zh": "Arm Cortex-M 家族",
          "en": "The Arm Cortex-M family"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Arm 的 Cortex-M 系列面向微控制器，涵盖 M0、M0+、M3、M4、M7、M23、M33、M55 等型号，并以 DSP 扩展、浮点单元、TrustZone 等特性区分定位；Arm 称其 M-Profile 架构面向成本与能效优化，提供低延迟、高度确定性的运行。",
              "en": "Arm's Cortex-M series for microcontrollers spans models such as M0, M0+, M3, M4, M7, M23, M33 and M55, differentiated by features such as DSP extensions, floating-point units and TrustZone; Arm describes its M-Profile architecture as cost- and energy-optimised with low-latency, highly deterministic operation."
            },
            "cites": [
              "bc-arm-cortexm-table"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "以 Cortex-M4 为例，其嵌套向量中断控制器（NVIC）最多支持 240 个中断和 256 级优先级，具体由芯片设计者裁剪；内核还带有供操作系统节拍使用的 24 位 SysTick 定时器。",
              "en": "In the Cortex-M4, the nested vectored interrupt controller (NVIC) supports up to 240 interrupts and 256 priority levels, configured as the chip designer chooses; the core also includes a 24-bit SysTick timer used as an operating-system tick."
            },
            "cites": [
              "bc-arm-cortexm4-ds",
              "bc-arm-cortexm4-trm",
              "bc-arm-irq-latency"
            ]
          }
        ]
      },
      {
        "id": "riscv",
        "title": {
          "zh": "RISC-V：开放标准指令集",
          "en": "RISC-V: an open standard ISA"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "RISC-V 是由非营利组织 RISC-V International 维护的开放标准指令集架构，其已批准规范覆盖非特权 ISA、特权架构、调试与跟踪等。基础整数 ISA 承袭精简指令集思想，不含分支延迟槽，并支持可选的变长指令编码。",
              "en": "RISC-V is an open standard instruction set architecture maintained by the non-profit RISC-V International, whose ratified specifications cover the unprivileged ISA, privileged architecture, debug and trace. Its base integer ISA follows reduced-instruction-set principles, has no branch delay slots and supports optional variable-length instruction encodings."
            },
            "cites": [
              "bc-riscv-about",
              "bc-riscv-isa-intro"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "RISC-V International 表示，经其批准的 ISA 与扩展是免版税、开放的基础模块，任何人都可据此设计自己的方案。但 RISC-V 规定的是 ISA，性能、功耗和外设仍取决于具体实现。",
              "en": "RISC-V International describes its ratified ISA and extensions as royalty-free, open building blocks that anyone may use to design their own solutions. RISC-V specifies an ISA, however, so performance, power and peripherals still depend on the particular implementation."
            },
            "cites": [
              "bc-riscv-about",
              "bc-riscv-isa-intro"
            ]
          }
        ]
      },
      {
        "id": "other-families",
        "title": {
          "zh": "其他内核家族",
          "en": "Other core families"
        },
        "blocks": [
          {
            "type": "table",
            "headers": [
              {
                "zh": "家族",
                "en": "Family"
              },
              {
                "zh": "来源",
                "en": "Origin"
              },
              {
                "zh": "典型定位",
                "en": "Typical role"
              }
            ],
            "rows": [
              {
                "cells": [
                  {
                    "zh": "Arm Cortex-M",
                    "en": "Arm Cortex-M"
                  },
                  {
                    "zh": "Arm 设计并授权的处理器 IP；ST 等厂商集成外设与存储",
                    "en": "Processor IP designed and licensed by Arm; vendors such as ST add peripherals and memory"
                  },
                  {
                    "zh": "低成本、高能效、低延迟的 MCU 内核",
                    "en": "Cost- and energy-efficient MCU cores with low latency"
                  }
                ],
                "cites": [
                  "bc-arm-cortexm-table",
                  "bc-st-stm32f103"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "RISC-V",
                    "en": "RISC-V"
                  },
                  {
                    "zh": "开放标准 ISA，由 RISC-V International 维护",
                    "en": "Open standard ISA maintained by RISC-V International"
                  },
                  {
                    "zh": "免版税开放基础，具体实现决定性能与功耗",
                    "en": "Royalty-free open foundation; the implementation determines performance and power"
                  }
                ],
                "cites": [
                  "bc-riscv-about"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "AVR",
                    "en": "AVR"
                  },
                  {
                    "zh": "Microchip 的 8 位 RISC 架构",
                    "en": "Microchip's 8-bit RISC architecture"
                  },
                  {
                    "zh": "集成 Flash、SRAM、EEPROM 的 8 位控制，如 AVR32DB",
                    "en": "8-bit control with integrated Flash, SRAM and EEPROM, as in AVR32DB"
                  }
                ],
                "cites": [
                  "bc-microchip-avr32db"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "MSP430",
                    "en": "MSP430"
                  },
                  {
                    "zh": "TI 的 16 位架构",
                    "en": "TI's 16-bit architecture"
                  },
                  {
                    "zh": "超低功耗，面向电池供电的测量应用",
                    "en": "Ultra-low power for battery-powered measurement applications"
                  }
                ],
                "cites": [
                  "bc-ti-msp430-product",
                  "bc-ti-msp430-ug"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "Cortex-M 的定位、型号与差异来自 Arm 官方对比表；NVIC 中断数/优先级与 SysTick 来自 Arm Cortex-M4 数据手册、技术参考手册和 Arm 技术博客。",
          "en": "Cortex-M positioning, models and feature differences come from Arm's official comparison table; the NVIC interrupt count, priority levels and SysTick come from the Arm Cortex-M4 datasheet, technical reference manual and Arm's technical blog."
        },
        "cites": [
          "bc-arm-cortexm-table",
          "bc-arm-cortexm4-ds",
          "bc-arm-cortexm4-trm",
          "bc-arm-irq-latency"
        ]
      },
      {
        "text": {
          "zh": "RISC-V 的开放标准属性、治理方与规范范围来自 RISC-V International 的官方页面与 ISA 规范。",
          "en": "RISC-V's status as an open standard, its governing body and the scope of its specifications come from RISC-V International's official pages and ISA specification."
        },
        "cites": [
          "bc-riscv-about",
          "bc-riscv-isa-intro"
        ]
      },
      {
        "text": {
          "zh": "AVR 与 MSP430 的规格和定位仅取自 Microchip、TI 的厂商资料；本文只是举例，不是完整家族清单，也未比较性能、市场份额或授权条款。",
          "en": "The specifications and positioning of AVR and MSP430 come only from Microchip and TI materials; they are examples, not an exhaustive list, and no performance, market-share or licensing comparison is made."
        },
        "cites": [
          "bc-microchip-avr32db",
          "bc-ti-msp430-product",
          "bc-ti-msp430-ug"
        ]
      },
      {
        "text": {
          "zh": "Arm 的具体授权条款未在本批次引用原文；正文只陈述 Cortex-M 被 ST 等厂商采用，以及 RISC-V 的开放标准声明。",
          "en": "Arm's specific licence terms are not quoted in this batch; the text states only that Cortex-M is used by vendors such as ST and repeats RISC-V's open-standard claim."
        },
        "cites": [
          "bc-st-stm32f103",
          "bc-riscv-about"
        ]
      }
    ],
    "sources": [
      "bc-st-stm32f103",
      "bc-arm-cortexm-table",
      "bc-arm-cortexm4-ds",
      "bc-arm-cortexm4-trm",
      "bc-arm-irq-latency",
      "bc-riscv-about",
      "bc-riscv-isa-intro",
      "bc-microchip-avr32db",
      "bc-ti-msp430-product",
      "bc-ti-msp430-ug"
    ]
  },
  "chips/memory": {
    "id": "memory",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "Flash、SRAM 与 EEPROM 是单片机最常见的三类存储器：Flash 掉电后保存程序，SRAM 提供快速的运行时数据区，EEPROM 适合少量反复改写的参数。容量、读写粒度与擦写寿命共同决定存储方案。",
      "en": "Flash, SRAM and EEPROM are the three most common memories on a microcontroller: Flash keeps programs when power is off, SRAM provides fast working space, and EEPROM stores small parameters that are rewritten repeatedly. Capacity, access granularity and erase/write endurance together determine the storage plan."
    },
    "sections": [
      {
        "id": "three-roles",
        "title": {
          "zh": "三类存储器各司其职",
          "en": "Three memories, three roles"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "以 AVR32DB 系列为例，一颗 8 位 MCU 集成 32 KB Flash、4 KB SRAM 和 512 字节 EEPROM。Flash 在系统内可自编程，用来保存程序；SRAM 掉电即失，用于运行时数据；EEPROM 可按字节擦写，适合校准值和配置等少量数据。",
              "en": "An AVR32DB-family 8-bit MCU, for example, integrates 32 KB of Flash, 4 KB of SRAM and 512 bytes of EEPROM. Flash is in-system self-programmable and stores the program; SRAM loses its contents on power loss and holds runtime data; EEPROM is byte-erasable and suits small items such as calibration values and configuration."
            },
            "cites": [
              "bc-microchip-avr32db"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "Flash 与 EEPROM 都非易失，但寿命不同：该型号 Flash 标称 1000 次擦写，EEPROM 为 100,000 次，因此不能像写 RAM 那样频繁改写 Flash。",
              "en": "Both Flash and EEPROM are non-volatile, but their endurance differs: in this device Flash is rated for 1,000 erase/write cycles and EEPROM for 100,000, so Flash cannot be rewritten as freely as RAM."
            },
            "cites": [
              "bc-microchip-avr32db"
            ]
          }
        ]
      },
      {
        "id": "endurance-emulation",
        "title": {
          "zh": "擦写寿命与 EEPROM 模拟",
          "en": "Endurance and EEPROM emulation"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "独立 EEPROM 往往更耐用。Microchip 24AA256 是 256 Kbit（32K×8）的 I²C 串行 EEPROM，标称 100 万次擦写、数据保持 200 年；这些数值取决于具体器件与使用条件。",
              "en": "Standalone EEPROMs are often more durable. Microchip's 24AA256 is a 256 Kbit (32K x 8) I²C serial EEPROM rated for 1,000,000 erase/write cycles and 200-year data retention; such figures depend on the device and operating conditions."
            },
            "cites": [
              "bc-microchip-24aa256"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "不少较新的 MCU 不再内置 EEPROM，而在片内 Flash 上用软件模拟：划出参数区、按页擦除并配合搬移管理，以避开 Flash 擦写次数有限的约束。ST 的 X-CUBE-EEPROM 就提供这种用 Flash 替代独立 EEPROM 的方案。",
              "en": "Many newer MCUs omit dedicated EEPROM and emulate it in on-chip Flash: a parameter area is set aside, erased in pages and managed with relocation to work around limited Flash endurance. ST's X-CUBE-EEPROM package provides such a Flash-based replacement for a standalone EEPROM."
            },
            "cites": [
              "bc-st-an4894"
            ]
          }
        ]
      },
      {
        "id": "sram-runtime",
        "title": {
          "zh": "运行时数据在 SRAM",
          "en": "Runtime data in SRAM"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "程序运行时，全局与静态变量、栈、堆以及 DMA 缓冲区通常占用 SRAM。STM32F103CB 提供最高 128 KB Flash 与 20 KB SRAM，体现了 MCU 常见的不对称配比：程序存储较大，数据存储较小。",
              "en": "At run time, global and static variables, the stack, the heap and DMA buffers usually occupy SRAM. The STM32F103CB offers up to 128 KB Flash and 20 KB SRAM, an asymmetric ratio typical of MCUs: program storage is larger, while data memory is small."
            },
            "cites": [
              "bc-st-stm32f103"
            ]
          }
        ]
      },
      {
        "id": "external-storage",
        "title": {
          "zh": "外部存储扩展",
          "en": "External storage"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "片内 Flash 不足时可外接串行 NOR Flash 等存储器。ST 的 Quad-SPI（QSPI）接口用于连接外部 Quad-SPI 存储器，扩展代码或数据空间；这类器件通过引脚和串行协议访问，需要驱动与地址映射，延迟也不同于片内总线。",
              "en": "When on-chip Flash is insufficient, external memory such as serial NOR Flash can be added. ST's Quad-SPI (QSPI) interface connects external Quad-SPI memories to extend code or data storage; these devices are accessed through pins and a serial protocol, need drivers and address mapping, and have different latency from the internal bus."
            },
            "cites": [
              "bc-st-an4760",
              "bc-winbond-w25q128jv"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "选型时要同时考虑容量、掉电保持、擦写寿命、擦除粒度、接口速度和成本；示例数值只适用于具体型号。",
              "en": "Selection should weigh capacity, retention, endurance, erase granularity, interface speed and cost together; the example figures apply only to the named parts."
            },
            "cites": [
              "bc-microchip-avr32db",
              "bc-st-an4894"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "Flash/SRAM/EEPROM 的容量与擦写寿命是 AVR32DB 数据手册与 24AA256 产品页给出的器件示例，不代表所有 MCU；其他器件差异很大。",
          "en": "The Flash, SRAM and EEPROM capacities and endurance figures are device examples from the AVR32DB datasheet and the 24AA256 product page, not representative of all MCUs; other parts differ widely."
        },
        "cites": [
          "bc-microchip-avr32db",
          "bc-microchip-24aa256"
        ]
      },
      {
        "text": {
          "zh": "EEPROM 模拟的做法与用 Flash 替代独立 EEPROM 的说法来自 ST AN4894；具体算法、可用型号及数据保持期需参考该应用笔记与对应产品数据手册。",
          "en": "The EEPROM emulation approach and the replacement of a standalone EEPROM by Flash come from ST AN4894; specific algorithms, supported devices and data-retention limits should be checked in that note and the relevant product datasheet."
        },
        "cites": [
          "bc-st-an4894"
        ]
      },
      {
        "text": {
          "zh": "QSPI 连接外部存储器的用途来自 ST AN4760；Winbond 页面仅用于确认 W25Q128JV 数据手册的公开条目，本文没有引用其擦写次数或保持期数值。",
          "en": "The use of QSPI for external memories comes from ST AN4760; the Winbond page is used only to confirm the public W25Q128JV datasheet listing, and no endurance or retention figures are quoted from it."
        },
        "cites": [
          "bc-st-an4760",
          "bc-winbond-w25q128jv"
        ]
      },
      {
        "text": {
          "zh": "SRAM 中放置全局变量、栈、堆与 DMA 缓冲区属于一般工程常识，未单独引用某一文档。",
          "en": "Placing globals, stack, heap and DMA buffers in SRAM is general engineering knowledge and is not attributed to a single document here."
        },
        "cites": []
      }
    ],
    "sources": [
      "bc-microchip-avr32db",
      "bc-microchip-24aa256",
      "bc-st-an4894",
      "bc-st-stm32f103",
      "bc-st-an4760",
      "bc-winbond-w25q128jv"
    ]
  },
  "chips/gpio-interrupt-timer": {
    "id": "gpio-interrupt-timer",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "GPIO 让 MCU 读写引脚电平，中断让外设主动通知 CPU，定时器提供精确的时间基准与波形，DMA 在后台搬运数据。四者配合，可把高频、时序严格的任务交给硬件，让 CPU 只做真正需要判断的事。",
      "en": "GPIO lets an MCU read and drive pins, interrupts let peripherals notify the CPU, timers provide precise timebases and waveforms, and DMA moves data in the background. Working together, they hand high-rate, timing-critical work to hardware and leave the CPU free for decisions."
    },
    "sections": [
      {
        "id": "gpio",
        "title": {
          "zh": "GPIO：可编程的引脚",
          "en": "GPIO: the programmable pin"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "GPIO 引脚的模式由寄存器配置。STM32F10x 支持浮空、上拉、下拉输入，推挽与开漏输出，以及把引脚交给片上外设的复用功能；复位后多数引脚为浮空输入。推挽输出能主动驱动高、低电平；开漏输出只能拉低，需配合上拉电阻，常用于 I²C 等共享总线。",
              "en": "A GPIO pin's mode is set through registers. STM32F10x pins support floating, pull-up and pull-down inputs; push-pull and open-drain outputs; and alternate-function modes that hand the pin to an on-chip peripheral. After reset most pins are floating inputs. A push-pull output drives both high and low, whereas an open-drain output only pulls low and needs a pull-up, as commonly used on shared buses such as I²C."
            },
            "cites": [
              "bc-st-rm0008"
            ]
          }
        ]
      },
      {
        "id": "interrupts",
        "title": {
          "zh": "中断：让硬件主动找 CPU",
          "en": "Interrupts: hardware calls the CPU"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "中断让外设或引脚事件打断当前指令流。STM32F10x 的外部中断/事件控制器（EXTI）可监视最多 20 条边沿检测线（多数型号 19 条），每条可独立选择上升沿、下降沿或双边沿触发，产生中断或事件；中断请求随后由 Cortex-M 的嵌套向量中断控制器（NVIC）仲裁优先级。",
              "en": "An interrupt lets a peripheral or pin event interrupt the current instruction stream. The STM32F10x external interrupt/event controller (EXTI) watches up to 20 edge-detector lines (19 on most devices); each line can independently select rising, falling or both edges and generate an interrupt or an event. The Cortex-M nested vectored interrupt controller (NVIC) then arbitrates priorities."
            },
            "cites": [
              "bc-st-rm0008",
              "bc-arm-cortexm4-trm"
            ]
          }
        ]
      },
      {
        "id": "timers",
        "title": {
          "zh": "定时器：对时钟计数",
          "en": "Timers: counting clock pulses"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "定时器对时钟脉冲计数：周期溢出可产生中断，输出比较可生成 PWM，输入捕获可测量外部信号的脉宽或频率。STM32F10x 的通用定时器带有预分频器、自动重装寄存器和多个捕获/比较通道，计数与波形由硬件完成，不受软件耗时的直接影响。",
              "en": "A timer counts clock pulses: periodic overflow can raise an interrupt, output compare can generate PWM, and input capture can measure pulse width or frequency. STM32F10x general-purpose timers include prescalers, auto-reload registers and capture/compare channels; counting and waveform generation happen in hardware, independent of software execution time."
            },
            "cites": [
              "bc-st-rm0008"
            ]
          }
        ]
      },
      {
        "id": "dma",
        "title": {
          "zh": "DMA：不占 CPU 的搬运工",
          "en": "DMA: moving data without the CPU"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "DMA 控制器直接在存储器与外设之间搬运数据，无需 CPU 逐字节读写。STM32F10x 的 DMA 支持外设到存储器、存储器到外设和存储器到存储器传输，并可设为循环模式，持续服务环形缓冲区等连续数据流。",
              "en": "A DMA controller moves data directly between memory and peripherals without the CPU reading and writing every byte. STM32F10x DMA supports peripheral-to-memory, memory-to-peripheral and memory-to-memory transfers, plus a circular mode that continuously serves ring buffers and other ongoing data flows."
            },
            "cites": [
              "bc-st-rm0008"
            ]
          }
        ]
      },
      {
        "id": "combined",
        "title": {
          "zh": "组合起来：一次自动采集",
          "en": "Putting it together: an automatic acquisition"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "典型采集链路：定时器以固定频率触发 ADC，ADC 完成后请 DMA 把结果写入内存缓冲区，缓冲区满或半满时产生中断通知 CPU。采样时刻由硬件定时器决定，搬运由 DMA 完成，CPU 只在需要时介入，从而减小定时抖动与中断负担。",
              "en": "A typical acquisition chain: a timer triggers ADC conversions at a fixed rate; on completion the ADC asks DMA to write results into a memory buffer; and a half-full or full buffer raises an interrupt to notify the CPU. The timer fixes the sampling instants, DMA does the movement, and the CPU steps in only when needed, reducing timing jitter and interrupt load."
            },
            "cites": [
              "bc-st-rm0008",
              "bc-ti-tm4c123"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "GPIO 模式、EXTI、定时器捕获/比较与 DMA 传输模式均来自 ST STM32F10x 参考手册 RM0008；这是单一厂商器件的实现说明，其他 MCU 的名称与细节不同。",
          "en": "GPIO modes, EXTI, timer capture/compare and DMA transfer modes all come from ST's STM32F10x reference manual RM0008; this describes one vendor's implementation, and other MCUs use different names and details."
        },
        "cites": [
          "bc-st-rm0008"
        ]
      },
      {
        "text": {
          "zh": "Cortex-M NVIC 的中断能力来自 Arm 官方数据手册与技术参考手册。",
          "en": "Cortex-M NVIC interrupt capabilities come from Arm's official data sheet and technical reference manual."
        },
        "cites": [
          "bc-arm-cortexm4-ds",
          "bc-arm-cortexm4-trm"
        ]
      },
      {
        "text": {
          "zh": "“定时器触发 ADC、DMA 搬运、缓冲中断”的组合是对 RM0008 各模块能力的应用说明，并非某型号的实测结果；实际触发矩阵与中断标志需查对应芯片手册。",
          "en": "The timer-triggers-ADC, DMA-moves-data, buffer-interrupt combination is an application-level description of the capabilities in RM0008, not a measured result on one part; actual trigger matrices and interrupt flags must be checked in the relevant chip manual."
        },
        "cites": [
          "bc-st-rm0008"
        ]
      },
      {
        "text": {
          "zh": "TI TM4C123GH6PM 产品页仅用于独立确认同类 Cortex-M4 MCU 也集成 GPIO 中断、定时器、12 位 SAR ADC 和 µDMA；不同厂商的实现细节不可互换。",
          "en": "The TI TM4C123GH6PM product page is used only to independently confirm that a comparable Cortex-M4 MCU also integrates GPIO interrupts, timers, 12-bit SAR ADCs and µDMA; implementation details are not interchangeable across vendors."
        },
        "cites": [
          "bc-ti-tm4c123"
        ]
      }
    ],
    "sources": [
      "bc-st-rm0008",
      "bc-arm-cortexm4-trm",
      "bc-arm-cortexm4-ds",
      "bc-ti-tm4c123"
    ]
  },
  "chips/analog-power-clock": {
    "id": "analog-power-clock",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "现实世界连续，MCU 内部离散。ADC 与 DAC 在模拟和数字之间转换，电源与时钟树提供能量和节拍，低功耗模式按需关断时钟和电源域，以延长电池续航。",
      "en": "The physical world is continuous while an MCU is digital. ADC and DAC convert between the analog and digital domains, power supplies and clock trees provide energy and timing, and low-power modes shut down clocks and power domains as needed to extend battery life."
    },
    "sections": [
      {
        "id": "adc-dac",
        "title": {
          "zh": "ADC 与 DAC：跨越模拟/数字边界",
          "en": "ADC and DAC: bridging the analog-digital boundary"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "ADC 把模拟电压转换为数字码。许多 MCU 采用逐次逼近型（SAR）ADC：输入先由采样保持电路稳定，再逐位比较，N 位转换通常需要 N 步；分辨率越高，量化台阶越小。Microchip 的 8 位 PIC 文档将这一流程描述为多路选择、采样保持、逐次逼近并写入结果寄存器。",
              "en": "An ADC converts an analog voltage into a digital code. Many MCUs use a successive-approximation-register (SAR) ADC: the input is first held by a sample-and-hold circuit, then resolved bit by bit, with N bits typically taking N steps; higher resolution means smaller quantisation steps. Microchip's 8-bit PIC documentation describes the flow as input multiplexing, sample-and-hold, successive approximation and writing the result register."
            },
            "cites": [
              "bc-adi-mt021",
              "bc-microchip-adc"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "STM32F10x 参考手册描述了 12 位 SAR ADC，以及部分型号具有的双通道 12 位电压输出 DAC，二者均可与 DMA 配合。实际精度还受参考电压、输入阻抗、采样时间和噪声影响。",
              "en": "The STM32F10x reference manual describes a 12-bit SAR ADC and, on some devices, a dual-channel 12-bit voltage-output DAC; both can work with DMA. Real accuracy is also affected by reference voltage, source impedance, sampling time and noise."
            },
            "cites": [
              "bc-st-rm0008",
              "bc-microchip-adc"
            ]
          }
        ]
      },
      {
        "id": "power",
        "title": {
          "zh": "电源：从输入电压到稳定轨",
          "en": "Power: from input voltage to clean rails"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "线性稳压器（LDO）让调整管工作在线性区，像可变电阻一样承担输入输出压差，电路简单、噪声较低，但压差或负载电流大时效率低、发热多。开关稳压器通过电感周期性储能与释能，效率更高，代价是纹波、元件数量和布局复杂度更高。",
              "en": "A linear regulator (LDO) keeps its pass transistor in the linear region, acting like a variable resistor across the input-output voltage difference; it is simple and relatively quiet, but efficiency is low and heat is high when the voltage drop or load current is large. A switching regulator transfers energy periodically through an inductor for higher efficiency, at the cost of ripple, more components and more complex layout."
            },
            "cites": [
              "bc-ti-snva558",
              "bc-ti-slva079"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "ST 建议每个 VDD/VSS 对放置 100 nF 陶瓷电容，并配 4.7–10 µF 储能电容，尽量靠近引脚；模拟电源 VDDA 通常还需额外滤波，以减小 ADC 噪声。",
              "en": "ST recommends a 100 nF ceramic capacitor for each VDD/VSS pair plus 4.7–10 µF of bulk capacitance, placed as close as possible to the pin; the analog supply VDDA usually needs extra filtering to reduce ADC noise."
            },
            "cites": [
              "bc-st-an4488"
            ]
          }
        ]
      },
      {
        "id": "clock-tree",
        "title": {
          "zh": "时钟树：一颗芯片里的多种节拍",
          "en": "Clock tree: several timebases on one chip"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "STM32F10x 的时钟控制模块管理内部 RC 振荡器 HSI、外部晶振 HSE、锁相环 PLL 以及低速 LSI/LSE，再经 AHB、APB2、APB1 预分频器分发给内核、总线和外设，让高速 CPU 与低速外设各取所需。",
              "en": "The STM32F10x clock controller manages the internal RC oscillator HSI, external crystal HSE, phase-locked loop PLL and low-speed LSI/LSE sources, then distributes clocks through AHB, APB2 and APB1 prescalers to the core, buses and peripherals, so fast CPUs and slow peripherals each get a suitable rate."
            },
            "cites": [
              "bc-st-rm0008"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "TI MSP430 的基础时钟模块产生 MCLK、SMCLK、ACLK 三个时钟，可从 XT1、XT2、VLO、REFO、DCO 等时钟源中选择，供 CPU 与不同外设使用。",
              "en": "TI's MSP430 basic clock module produces three clocks, MCLK, SMCLK and ACLK, selectable from sources such as XT1, XT2, VLO, REFO and DCO for the CPU and various peripherals."
            },
            "cites": [
              "bc-ti-msp430-ug"
            ]
          }
        ]
      },
      {
        "id": "low-power",
        "title": {
          "zh": "低功耗模式：关掉不需要的部分",
          "en": "Low-power modes: turning off what is not needed"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "低功耗靠按需关断时钟和模块。STM32F10x 有睡眠、停止和待机模式：睡眠只停 CPU 时钟，外设可继续工作；停止模式关闭主要时钟但保留寄存器和 SRAM；待机模式关断 1.8 V 域，除备份域外 SRAM 与寄存器内容丢失。",
              "en": "Low power comes from shutting down clocks and modules as needed. STM32F10x offers Sleep, Stop and Standby modes: Sleep stops only the CPU clock while peripherals may keep running; Stop turns off the main clocks but retains registers and SRAM; Standby powers down the 1.8 V domain, losing SRAM and register contents except in the backup domain."
            },
            "cites": [
              "bc-st-rm0008"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "MSP430 用状态寄存器选择 LPM0–LPM4 等模式，按组合关闭 MCLK、SMCLK、ACLK；中断可唤醒 CPU，处理完后恢复原来的低功耗模式。",
              "en": "The MSP430 selects low-power modes LPM0–LPM4 through status-register bits, disabling combinations of MCLK, SMCLK and ACLK; an interrupt can wake the CPU, which then returns to its previous low-power mode after servicing the event."
            },
            "cites": [
              "bc-ti-msp430-ug",
              "bc-ti-msp430-product"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "SAR ADC 的逐次逼近与采样保持原理由 Analog Devices 教程与 Microchip 官方文档相互印证；具体型号的位数、通道和转换时间需查阅对应数据手册。",
          "en": "The sample-and-hold and successive-approximation principles of SAR ADCs are supported by both the Analog Devices tutorial and Microchip's official documentation; bit count, channels and conversion time for a specific part must be checked in its datasheet."
        },
        "cites": [
          "bc-adi-mt021",
          "bc-microchip-adc"
        ]
      },
      {
        "text": {
          "zh": "线性/开关稳压与 LDO 压差的说明来自 TI 应用报告；去耦数值来自 ST 的 STM32F4 硬件开发应用笔记，是厂商推荐值而非普适规定。",
          "en": "The linear/switching regulator and LDO dropout explanations come from TI application reports; the decoupling values come from ST's STM32F4 hardware-development note and are vendor recommendations, not universal rules."
        },
        "cites": [
          "bc-ti-snva558",
          "bc-ti-slva079",
          "bc-st-an4488"
        ]
      },
      {
        "text": {
          "zh": "时钟树与低功耗模式分别由 ST STM32F10x 参考手册和 TI MSP430 用户指南/产品页支持；不同系列差异很大，寄存器、模式名称与可用时钟源不可直接套用。",
          "en": "The clock tree and low-power modes are supported by the ST STM32F10x reference manual and the TI MSP430 user's guide/product page; families differ widely, so registers, mode names and available clock sources are not directly interchangeable."
        },
        "cites": [
          "bc-st-rm0008",
          "bc-ti-msp430-ug",
          "bc-ti-msp430-product"
        ]
      },
      {
        "text": {
          "zh": "DAC 只确认 STM32F10x 部分型号具备；某个具体封装或型号是否带 DAC 需查其数据手册。",
          "en": "The DAC is confirmed only for some STM32F10x devices; whether a particular package or part includes it must be checked in its datasheet."
        },
        "cites": [
          "bc-st-rm0008"
        ]
      }
    ],
    "sources": [
      "bc-adi-mt021",
      "bc-microchip-adc",
      "bc-st-rm0008",
      "bc-ti-snva558",
      "bc-ti-slva079",
      "bc-st-an4488",
      "bc-ti-msp430-ug",
      "bc-ti-msp430-product"
    ]
  },
  "chips/board-min-system": {
    "id": "board-min-system",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "从原理图到可运行的电路板，是把芯片资料变成实物的过程。对 MCU 来说，最小系统通常包括电源与去耦、时钟、复位、启动配置和调试接口；合理的原理图与 PCB 布局让这些电路可靠工作。",
      "en": "Turning a schematic into a working board is how datasheet knowledge becomes hardware. For an MCU, a minimal system usually includes power and decoupling, clock, reset, boot configuration and a debug interface; sensible schematic and PCB layout make these circuits reliable."
    },
    "sections": [
      {
        "id": "schematic-pcb",
        "title": {
          "zh": "原理图与 PCB 的分工",
          "en": "Schematic and PCB"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "原理图用元件符号和连线表达电气连接，同一网络也可用网络标签在图纸各处相连；PCB 则把这些连接实现为铜箔走线、焊盘、过孔和铜平面。原理图回答“谁和谁相连”，PCB 回答“这些连接在物理上如何可靠排布”。",
              "en": "A schematic uses component symbols and wires to express electrical connections, and a shared net label can join parts of the same net across the sheet; a PCB realises those connections as copper traces, pads, vias and copper planes. The schematic answers what connects to what, while the PCB answers how those connections are arranged reliably in physical space."
            },
            "cites": [
              "bc-nyu-pcb",
              "bc-sparkfun-pcb"
            ]
          }
        ]
      },
      {
        "id": "minimal-system",
        "title": {
          "zh": "最小系统包含什么",
          "en": "What a minimal system needs"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "ST 把 STM32F10xxx 的最小硬件资源归纳为电源、时钟管理、复位控制、启动模式设置和调试管理，并给出参考原理图；缺了任何一项，芯片可能不上电、不起振、不启动，或无法下载调试。",
              "en": "ST groups the minimum hardware resources for an STM32F10xxx into power supply, clock management, reset control, boot-mode settings and debug management, and provides reference schematics; if any one is missing, the chip may fail to power up, oscillate, boot or be programmed and debugged."
            },
            "cites": [
              "bc-st-an2586"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "以 STM32F10x 为例，电源引脚需按数据手册接好并去耦；BOOT0/BOOT1 决定从主 Flash、系统存储器还是 SRAM 启动；时钟可由内部 RC 振荡器或外部晶振提供；调试使用 SWJ-DP 接口。",
              "en": "For the STM32F10x, supply pins must be connected and decoupled as the datasheet requires; BOOT0/BOOT1 select booting from main Flash, system memory or SRAM; the clock may come from an internal RC oscillator or an external crystal; debugging uses the SWJ-DP interface."
            },
            "cites": [
              "bc-st-an2586",
              "bc-st-an4488"
            ]
          }
        ]
      },
      {
        "id": "layout-decoupling",
        "title": {
          "zh": "布局与去耦",
          "en": "Layout and decoupling"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "ST 建议多层 PCB 将一层专门作为地（VSS）平面、另一层作为电源（VDD）平面；每个 VDD/VSS 对配置 100 nF 陶瓷电容并配 4.7–10 µF 储能电容，两个电容并联且尽量靠近对应引脚；晶振等时钟器件也应靠近 MCU 时钟引脚。",
              "en": "ST recommends that a multilayer PCB dedicate one layer to ground (VSS) and another to the supply (VDD); each VDD/VSS pair gets a 100 nF ceramic capacitor plus a 4.7–10 µF bulk capacitor in parallel, placed as close as possible to the pin; crystal and external clock components should also sit close to the MCU clock pins."
            },
            "cites": [
              "bc-st-an4488"
            ]
          }
        ]
      },
      {
        "id": "debug-interface",
        "title": {
          "zh": "调试接口",
          "en": "Debug interface"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "STM32F10xxx 的 SWJ-DP 是 Arm CoreSight 调试端口，把 5 引脚的 JTAG-DP 与 2 引脚的 SW-DP 合在一起；SWD 只需 SWCLK 与 SWDIO 两根线即可下载和调试，可节省引脚。",
              "en": "The SWJ-DP integrated in STM32F10xxx is an Arm CoreSight debug port that combines a 5-pin JTAG-DP with a 2-pin SW-DP; SWD needs only SWCLK and SWDIO to program and debug, saving pins."
            },
            "cites": [
              "bc-st-an2586"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "JTAG 源于 IEEE 1149.1 标准，该标准定义测试访问端口（TAP）和边界扫描寄存器，用于测试已装配电路板的互连与芯片；MCU 调试借用了这一接口，但标准本身主要面向边界扫描测试。",
              "en": "JTAG originates in IEEE 1149.1, which defines a test access port (TAP) and boundary-scan register for testing assembled board interconnections and chips; MCU debugging reuses this interface, but the standard itself is primarily about boundary-scan test."
            },
            "cites": [
              "bc-ieee-1149"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "最小系统的组成（电源、时钟、复位、启动模式、调试管理）来自 ST AN2586；具体连接与数值仅适用于 STM32F10xxx，其他 MCU 必须以其数据手册为准。",
          "en": "The composition of the minimal system (power, clock, reset, boot mode, debug management) comes from ST AN2586; specific connections and values apply only to STM32F10xxx, and other MCUs must be checked against their own datasheets."
        },
        "cites": [
          "bc-st-an2586"
        ]
      },
      {
        "text": {
          "zh": "去耦容值与多层板电源/接地层建议来自 ST AN4488，是 STM32F4 系列的推荐布局，不是强制标准。",
          "en": "The decoupling values and multilayer supply/ground-plane guidance come from ST AN4488 and are layout recommendations for the STM32F4 family, not mandatory standards."
        },
        "cites": [
          "bc-st-an4488"
        ]
      },
      {
        "text": {
          "zh": "原理图网络与 PCB 走线、过孔、平面等术语来自 NYU 课程讲义和 SparkFun 教程，均为入门教学资料（B 级）。",
          "en": "Schematic nets and PCB terms such as traces, vias and planes come from an NYU course handout and the SparkFun tutorial, both introductory teaching material (kind B)."
        },
        "cites": [
          "bc-nyu-pcb",
          "bc-sparkfun-pcb"
        ]
      },
      {
        "text": {
          "zh": "SWD 两线、JTAG 五引脚与 SWJ-DP 的描述来自 ST AN2586 对 Arm CoreSight 的说明；IEEE 1149.1 定义的是边界扫描测试架构，不等同于所有调试功能。",
          "en": "The two-wire SWD, five-pin JTAG and SWJ-DP description comes from ST AN2586's account of Arm CoreSight; IEEE 1149.1 defines a boundary-scan test architecture and is not equivalent to every debug function."
        },
        "cites": [
          "bc-st-an2586",
          "bc-ieee-1149"
        ]
      }
    ],
    "sources": [
      "bc-nyu-pcb",
      "bc-sparkfun-pcb",
      "bc-st-an2586",
      "bc-st-an4488",
      "bc-ieee-1149"
    ]
  },
  "modules/short-range-wireless": {
    "id": "short-range-wireless",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "Wi-Fi、蓝牙、Zigbee、Thread 与 Matter 并不处于同一层次：前四者是无线接入技术，Matter 则是让不同品牌智能家居设备互操作的应用层协议。",
      "en": "Wi-Fi, Bluetooth, Zigbee, Thread and Matter do not sit at the same layer: the first four are wireless access technologies, while Matter is an application layer that lets smart-home devices from different vendors interoperate."
    },
    "sections": [
      {
        "id": "separate-the-layers",
        "title": {
          "zh": "先分清层次",
          "en": "Separate the layers"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "短距离无线没有一种方案通吃。Wi-Fi 是基于 IEEE 802.11 系列、由 Wi-Fi 联盟认证的无线局域网技术。蓝牙分为经典蓝牙（BR/EDR）和低功耗蓝牙（LE）：前者常用于点对点音频流等连续业务，后者自 Core 4.0 引入，面向纽扣电池供电的间歇通信。",
              "en": "No single short-range radio fits every job. Wi-Fi is a wireless LAN technology based on the IEEE 802.11 family and certified by the Wi-Fi Alliance. Bluetooth comes in Classic (BR/EDR), often used for continuous point-to-point traffic such as audio streaming, and Bluetooth LE, introduced in Core 4.0 for intermittent communication on coin-cell power."
            },
            "cites": [
              "mod-wifi-macphy",
              "mod-ieee80211",
              "mod-bluetooth-overview",
              "mod-bluetooth-le-primer"
            ]
          }
        ]
      },
      {
        "id": "low-power-mesh",
        "title": {
          "zh": "低功耗网状网：Zigbee 与 Thread",
          "en": "Low-power mesh: Zigbee and Thread"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Zigbee 与 Thread 都基于 IEEE 802.15.4 射频，采用自组网、可自愈的网状拓扑，适合低功耗传感与控制。Zigbee 是覆盖全栈的开放标准，并定义统一的数据模型；Thread 则在 802.15.4 上承载 IPv6，面向设备到设备、设备到云的 IP 通信，并要求设备经过认证、通信加密。",
              "en": "Zigbee and Thread both build on IEEE 802.15.4 radios and use self-organizing, self-healing mesh topologies suited to low-power sensing and control. Zigbee is an open full-stack standard with a unified data model. Thread carries IPv6 over 802.15.4 for device-to-device and device-to-cloud IP communication, and requires authenticated devices and encrypted communications."
            },
            "cites": [
              "mod-zigbee-csa",
              "mod-zigbee-faq",
              "mod-thread-group",
              "mod-openthread-primer"
            ]
          }
        ]
      },
      {
        "id": "matter-application-layer",
        "title": {
          "zh": "Matter：统一应用层",
          "en": "Matter: a common application layer"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Matter 是连接标准联盟推动的开放智能家居协议，位于应用层。它不取代底层射频：设备配网时使用低功耗蓝牙，运行时通过 Wi-Fi、Thread 或以太网通信。Zigbee 与 Matter 是不同技术，但可通过桥接设备共存。",
              "en": "Matter is an open smart-home protocol promoted by the Connectivity Standards Alliance; it sits at the application layer. It does not replace the radios underneath: devices use Bluetooth LE for setup and then Wi-Fi, Thread or Ethernet for operation. Zigbee and Matter are distinct technologies but can coexist through bridges."
            },
            "cites": [
              "mod-matter-faq",
              "mod-zigbee-faq"
            ]
          }
        ]
      },
      {
        "id": "how-to-choose",
        "title": {
          "zh": "怎么选",
          "en": "How to choose"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "Wi-Fi：需要接入无线局域网和数据速率较高的设备。",
                  "en": "Wi-Fi: devices that need wireless LAN access and higher data rates."
                },
                "cites": [
                  "mod-wifi-macphy",
                  "mod-ieee80211"
                ]
              },
              {
                "text": {
                  "zh": "经典蓝牙或 LE：音频、可穿戴、传感器以及手机配网等点对点短数据场景。",
                  "en": "Classic Bluetooth or LE: point-to-point short-data uses such as audio, wearables, sensors and phone-based setup."
                },
                "cites": [
                  "mod-bluetooth-overview",
                  "mod-bluetooth-le-primer",
                  "mod-matter-faq"
                ]
              },
              {
                "text": {
                  "zh": "Zigbee：需要成熟的全栈网状网与自身数据模型；Thread：需要原生 IPv6 的网状网，尤其配合 Matter 时。",
                  "en": "Zigbee: when a mature full-stack mesh and its data model fit the product; Thread: when a native IPv6 mesh is wanted, especially alongside Matter."
                },
                "cites": [
                  "mod-zigbee-faq",
                  "mod-openthread-primer",
                  "mod-matter-faq"
                ]
              },
              {
                "text": {
                  "zh": "Matter：选择设备互通所用的应用层；底层仍需在 Wi-Fi、Thread 或以太网中选一个。",
                  "en": "Matter: choose the application layer for interoperability; the underlying transport still has to be one of Wi-Fi, Thread or Ethernet."
                },
                "cites": [
                  "mod-matter-faq"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "各技术的定位取自标准组织或项目官方文档；Wi-Fi、蓝牙、Zigbee、Matter 的官网正文在抓取时被截断或未渲染，关键表述用搜索结果中同一官方页面的摘要补核。",
          "en": "Each technology's positioning comes from the standards body or project's official documentation. Wi-Fi, Bluetooth, Zigbee and Matter page bodies were truncated or unrendered during fetch; key wording was checked against search excerpts of the same official pages."
        },
        "cites": [
          "mod-wifi-macphy",
          "mod-bluetooth-overview",
          "mod-zigbee-csa",
          "mod-matter-faq"
        ]
      },
      {
        "text": {
          "zh": "Wi-Fi 与 IEEE 802.11、Zigbee 和 Thread 与 IEEE 802.15.4 的对应关系有官方文档直接支持；Matter 的配网与承载方式来自 CSA 官方 FAQ。",
          "en": "The Wi-Fi to IEEE 802.11 relationship and the shared IEEE 802.15.4 basis of Zigbee and Thread are directly supported by official documentation; Matter's setup and transports come from CSA's official FAQ."
        },
        "cites": [
          "mod-ieee80211",
          "mod-zigbee-faq",
          "mod-openthread-primer",
          "mod-matter-faq"
        ]
      },
      {
        "text": {
          "zh": "本条目没有比较吞吐、距离、节点数或功耗的实测数据，也未把厂商宣传中的 Mesh 规模数字当作结论依据。",
          "en": "This entry compares no measured throughput, range, node count or power figures, and does not use promotional mesh-scale numbers as evidence."
        },
        "cites": []
      }
    ],
    "sources": [
      "mod-wifi-macphy",
      "mod-ieee80211",
      "mod-bluetooth-overview",
      "mod-bluetooth-le-primer",
      "mod-zigbee-csa",
      "mod-zigbee-faq",
      "mod-thread-group",
      "mod-openthread-primer",
      "mod-matter-faq"
    ]
  },
  "modules/cellular-lpwan": {
    "id": "cellular-lpwan",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "NB-IoT 与 LTE-M 是 3GPP 面向低功耗广域的蜂窝技术，由运营商在授权频谱提供；LoRa 是物理层扩频调制，LoRaWAN 在其上提供开放的网络协议，使用免许可频谱并可建设公网、专网或社区网络。",
      "en": "NB-IoT and LTE-M are 3GPP low-power wide-area cellular technologies delivered by operators in licensed spectrum. LoRa is a spread-spectrum physical-layer modulation, and LoRaWAN provides an open network protocol on top of it using unlicensed spectrum, with public, private or community networks."
    },
    "sections": [
      {
        "id": "why-lpwan",
        "title": {
          "zh": "为什么需要 LPWAN",
          "en": "Why LPWAN"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "许多物联网端点只需小数据包、远距离和多年电池寿命，这催生了低功耗广域网（LPWAN）。3GPP 在 Release 13 同时标准化 EC-GSM-IoT、LTE-M 和 NB-IoT，目标包括广覆盖、海量低吞吐设备、低功耗、低成本与简化网络架构。",
              "en": "Many IoT endpoints need only small packets, long range and multi-year battery life, which motivated low-power wide-area networks (LPWAN). In Release 13, 3GPP standardized EC-GSM-IoT, LTE-M and NB-IoT together, targeting wide coverage, massive numbers of low-throughput devices, low power, low cost and a simplified network architecture."
            },
            "cites": [
              "mod-3gpp-ciot",
              "mod-3gpp-nbiot"
            ]
          }
        ]
      },
      {
        "id": "nbiot-and-ltem",
        "title": {
          "zh": "NB-IoT 与 LTE-M",
          "en": "NB-IoT and LTE-M"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "NB-IoT 是 3GPP 为低功耗广域物联网引入的窄带蜂窝技术：可在 LTE 载波带内、保护带或独立频谱部署，系统带宽可低至 200 kHz，适合室内深度覆盖、低吞吐、时延不敏感、超低成本的设备。LTE-M（Cat-M1/Cat-M2）同样面向机器通信，但带宽更宽、时延更低、吞吐更高，可承载 IP 语音等业务。两者都由运营商在授权频谱提供，GSMA 的 Mobile IoT 计划即面向这两项 3GPP 技术。",
              "en": "NB-IoT is a narrowband cellular technology introduced by 3GPP for low-power wide-area IoT. It can be deployed in-band within an LTE carrier, in the LTE guard band or in standalone spectrum; its system bandwidth can be as low as 200 kHz, and it targets deep indoor coverage, low throughput, delay-insensitive and ultra-low-cost devices. LTE-M (Cat-M1/Cat-M2) also targets machine communications but offers wider bandwidth, lower latency and higher throughput, enough for services such as IP voice. Both are operator-provided in licensed spectrum; GSMA's Mobile IoT initiative covers these two 3GPP technologies."
            },
            "cites": [
              "mod-3gpp-ciot",
              "mod-3gpp-nbiot",
              "mod-gsma-mobile-iot"
            ]
          }
        ]
      },
      {
        "id": "lora-and-lorawan",
        "title": {
          "zh": "LoRa 与 LoRaWAN",
          "en": "LoRa and LoRaWAN"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "LoRa 走的是另一条路线。Semtech 把 LoRa 定义为源于线性调频扩频（CSS）的扩频调制，属于物理层；LoRaWAN 是 LoRa 联盟维护的开放网络协议与端到端架构，面向电池供电的终端。网络通常呈星型汇聚拓扑：网关把终端消息转发给网络服务器，再路由到应用服务器，并用由根密钥派生的会话密钥做对称加密。它使用免许可的 Sub-GHz ISM 频段，任何人都能建设公网、专网或社区网络；但它面向小数据包的 Massive IoT，不适合每设备每天数 MB 级的数据量或毫秒级实时控制。",
              "en": "LoRa takes a different route. Semtech defines LoRa as a spread-spectrum modulation derived from chirp spread spectrum (CSS), a physical-layer technology; LoRaWAN is the open network protocol and end-to-end architecture maintained by the LoRa Alliance for battery-powered end-devices. Networks typically use a star-of-stars topology: gateways relay device messages to a network server, which routes them to application servers, and symmetric session keys derived from root keys protect the radio link. It uses unlicensed sub-GHz ISM bands, so anyone can build public, private or community networks; however, it targets massive IoT with small packets and is not suited to megabytes per device per day or millisecond real-time control."
            },
            "cites": [
              "mod-semtech-lora",
              "mod-lora-alliance-developers",
              "mod-lorawan-spec-v11",
              "mod-lora-alliance-blog"
            ]
          }
        ]
      },
      {
        "id": "choosing-a-network",
        "title": {
          "zh": "选型边界",
          "en": "Choosing a network"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "选型先看网络由谁建设和运维。NB-IoT 与 LTE-M 依托移动网络和授权频谱，适合广域、由运营商管理的连接；其中 NB-IoT 偏向超低功耗、深覆盖与低数据量，LTE-M 偏向更低时延、更高吞吐和 IP 语音。LoRaWAN 可由企业、社区或运营商自建网络，适合自己掌控网关、终端数据量小且时延不敏感的场景。",
              "en": "Start with who builds and operates the network. NB-IoT and LTE-M rely on mobile networks and licensed spectrum, suited to wide-area operator-managed connectivity; NB-IoT leans toward ultra-low power, deep coverage and low data volumes, while LTE-M leans toward lower latency, higher throughput and IP voice. LoRaWAN networks can be built by enterprises, communities or operators, suited to cases where the user controls gateways, traffic is small and latency is not critical."
            },
            "cites": [
              "mod-3gpp-ciot",
              "mod-3gpp-nbiot",
              "mod-gsma-mobile-iot",
              "mod-lora-alliance-blog"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "NB-IoT、LTE-M 的定位与能力取自 3GPP 官方文章，并由 GSMA 的 Mobile IoT 页面交叉确认授权频谱与运营商定位。",
          "en": "The positioning and capabilities of NB-IoT and LTE-M come from 3GPP official articles and are cross-checked against GSMA's Mobile IoT page for licensed-spectrum and operator positioning."
        },
        "cites": [
          "mod-3gpp-ciot",
          "mod-3gpp-nbiot",
          "mod-gsma-mobile-iot"
        ]
      },
      {
        "text": {
          "zh": "LoRa 为物理层调制、LoRaWAN 为联盟维护的开放标准，这一分层由 Semtech 与 LoRa Alliance 文档支撑；免许可 Sub-GHz ISM、公私网部署与小数据量定位来自 LoRa Alliance 官方博客与 v1.1 规范页。",
          "en": "The split between LoRa as a physical-layer modulation and LoRaWAN as the alliance's open standard is supported by Semtech and LoRa Alliance documents; the unlicensed sub-GHz ISM use, public/private network options and small-packet positioning come from the official LoRa Alliance blog and the v1.1 specification page."
        },
        "cites": [
          "mod-semtech-lora",
          "mod-lora-alliance-developers",
          "mod-lorawan-spec-v11",
          "mod-lora-alliance-blog"
        ]
      },
      {
        "text": {
          "zh": "除 3GPP 原文给出的 200 kHz 系统带宽外，未使用覆盖、速率、时延、电池寿命或市场份额数值；LoRaWAN v1.1 页面已标注不推荐用于新设计，本条目仅用其描述协议架构与安全机制。",
          "en": "Apart from the 200 kHz system bandwidth stated by 3GPP, no coverage, data-rate, latency, battery-life or market-share figures are used. The LoRaWAN v1.1 page is marked not recommended for new designs; it is cited only for protocol architecture and security mechanisms."
        },
        "cites": [
          "mod-3gpp-ciot",
          "mod-lorawan-spec-v11"
        ]
      }
    ],
    "sources": [
      "mod-3gpp-ciot",
      "mod-3gpp-nbiot",
      "mod-gsma-mobile-iot",
      "mod-semtech-lora",
      "mod-lora-alliance-developers",
      "mod-lorawan-spec-v11",
      "mod-lora-alliance-blog"
    ]
  },
  "modules/industrial-fieldbus": {
    "id": "industrial-fieldbus",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "现场总线把控制器、传感器与执行器连成实时控制网络。CAN 及其高层协议 CANopen 覆盖从数据链路到设备行规，Modbus 提供简单的请求/响应应用协议，工业以太网则在标准以太网上实现确定性实时通信。",
      "en": "Fieldbuses link controllers, sensors and actuators into real-time control networks. CAN and its higher-layer protocol CANopen cover everything from the data link to device profiles, Modbus provides a simple request/response application protocol, and Industrial Ethernet brings deterministic real-time communication onto standard Ethernet."
    },
    "sections": [
      {
        "id": "fieldbus-needs",
        "title": {
          "zh": "现场控制的通信需求",
          "en": "What industrial control needs"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "工业现场网络要具备确定性、抗干扰和故障诊断能力。CAN 是面向嵌入式控制的多点广播串行总线：多个节点可竞争发送，帧标识符既表示内容也决定优先级，标识符数值越小优先级越高；同时具备错误检测、自动重传与故障隔离机制。其数据链路层由 ISO 11898 系列规定。",
              "en": "Industrial networks need determinism, noise immunity and fault diagnosis. CAN is a multi-drop broadcast serial bus for embedded control: nodes contend for transmission, and the frame identifier both names the content and determines priority, with lower identifier values winning. It also provides error detection, automatic retransmission and fault confinement. Its data link layer is specified in the ISO 11898 series."
            },
            "cites": [
              "mod-cia-can-knowledge",
              "mod-cia-can-cc"
            ]
          }
        ]
      },
      {
        "id": "can-and-can-fd",
        "title": {
          "zh": "CAN 与 CAN FD",
          "en": "CAN and CAN FD"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "经典 CAN（CAN CC）支持 11 位或 29 位标识符，帧内数据为 0 至 8 字节。CAN FD 保留仲裁机制，把数据字段最多扩展到 64 字节，并允许在数据阶段通过 BRS 位切换到更高比特率：仲裁阶段比特率受拓扑限制最高 1 Mbit/s，数据阶段上限取决于收发器与网络设计；它还采用更长的 CRC 与固定填充位提升可靠性。因此，CAN FD 不只是提高时钟，还需要控制器、收发器、布线和位定时共同匹配。",
              "en": "Classic CAN (CAN CC) supports 11-bit or 29-bit identifiers and carries 0 to 8 data bytes per frame. CAN FD keeps the arbitration mechanism, extends the data field to as many as 64 bytes, and can switch to a higher bit rate in the data phase via the BRS bit: the arbitration phase is limited to 1 Mbit/s by topology, while the data-phase ceiling depends on transceivers and network design. Longer CRCs and fixed stuff bits improve reliability. CAN FD is therefore not just a faster clock: controller, transceiver, wiring and bit timing must all match."
            },
            "cites": [
              "mod-cia-can-cc",
              "mod-cia-can-fd"
            ]
          }
        ]
      },
      {
        "id": "canopen-and-modbus",
        "title": {
          "zh": "CANopen 与 Modbus",
          "en": "CANopen and Modbus"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "CANopen 是 CAN 之上的高层协议与设备行规集合：CANopen CC（CiA 301）基于 CAN CC，CANopen FD（CiA 1301）基于 CAN FD。它用对象字典统一描述通信参数与应用参数，并提供 PDO、SDO、NMT 等通信对象，让设备以标准化接口交换过程数据、配置参数和网络管理信息。Modbus 是独立于 CAN 的应用层协议，应用规范 V1.1b3 定义功能码与事务格式；串行链路有 ASCII 与 RTU 两种编码，Modbus TCP 则把 Modbus 数据帧封装进 TCP/IP。",
              "en": "CANopen is a set of higher-layer protocols and device profiles on top of CAN: CANopen CC (CiA 301) is based on CAN CC, and CANopen FD (CiA 1301) on CAN FD. Its object dictionary describes communication and application parameters in a uniform way, and communication objects such as PDO, SDO and NMT give devices standardized interfaces for process data, configuration parameters and network management. Modbus is an application-layer protocol independent of CAN; Application Protocol V1.1b3 defines function codes and transaction formats, the serial line has ASCII and RTU encodings, and Modbus TCP encapsulates Modbus data frames in TCP/IP."
            },
            "cites": [
              "mod-cia-can-knowledge",
              "mod-cia-canopen",
              "mod-modbus-intro",
              "mod-modbus-specs"
            ]
          }
        ]
      },
      {
        "id": "industrial-ethernet",
        "title": {
          "zh": "工业以太网",
          "en": "Industrial Ethernet"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "工业以太网把标准以太网带入控制器与现场设备之间。EtherNet/IP 在未修改的标准以太网上承载 CIP；PROFINET 在标准以太网上并行提供 TCP/IP、绕过 TCP/IP 的实时通道（RT）和面向高精度运动控制的等时实时通道（IRT）；EtherCAT 把数据直接嵌入标准以太网帧，从站控制器在帧经过时以硬件读写数据。多种工业以太网可共存于同一网络基础设施，但协议不同通常不能直接互通，需要网关或协议转换器。",
              "en": "Industrial Ethernet brings standard Ethernet between controllers and field devices. EtherNet/IP carries CIP over standard, unmodified Ethernet. PROFINET provides standard TCP/IP, a real-time channel (RT) that bypasses TCP/IP, and an isochronous real-time channel (IRT) for highly precise motion control, all in parallel on standard Ethernet. EtherCAT embeds its data directly in standard Ethernet frames, and subdevice controllers read and insert data in hardware as frames pass. Different industrial Ethernets can share network infrastructure, but different protocols generally do not interoperate directly and need gateways or protocol converters."
            },
            "cites": [
              "mod-odva-ethernetip",
              "mod-pi-profinet",
              "mod-etg-ethercat"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "CAN、CAN FD、CANopen 的机制与标准编号主要取自 CAN in Automation（CiA）官方知识页；CiA 是 CANopen 规范的制定方，属一手来源。",
          "en": "The mechanisms and standard numbers for CAN, CAN FD and CANopen come mainly from official CAN in Automation (CiA) knowledge pages; CiA is the standards body for CANopen, so this is a primary source."
        },
        "cites": [
          "mod-cia-can-knowledge",
          "mod-cia-can-cc",
          "mod-cia-can-fd",
          "mod-cia-canopen"
        ]
      },
      {
        "text": {
          "zh": "Modbus 的功能码、V1.1b3 规范与 ASCII、RTU、TCP 形态来自 Modbus Organization 官方介绍与规范索引；官方 PDF 直链抓取返回 404，未逐条核对规范正文。",
          "en": "Modbus function codes, the V1.1b3 specification and the ASCII, RTU and TCP forms come from the official Modbus Organization introduction and specification index. A direct official PDF link returned 404, so the specification body was not checked line by line."
        },
        "cites": [
          "mod-modbus-intro",
          "mod-modbus-specs"
        ]
      },
      {
        "text": {
          "zh": "EtherNet/IP、PROFINET、EtherCAT 的定位来自各自组织官网；未比较市场份额、节点数或实测周期，官方宣称的实时能力不代表任意网络配置下的实测性能。",
          "en": "The positioning of EtherNet/IP, PROFINET and EtherCAT comes from each organization's official site; no market share, node counts or measured cycle times are compared, and official real-time claims do not represent measured performance on every network configuration."
        },
        "cites": [
          "mod-odva-ethernetip",
          "mod-pi-profinet",
          "mod-etg-ethercat"
        ]
      }
    ],
    "sources": [
      "mod-cia-can-knowledge",
      "mod-cia-can-cc",
      "mod-cia-can-fd",
      "mod-cia-canopen",
      "mod-modbus-intro",
      "mod-modbus-specs",
      "mod-odva-ethernetip",
      "mod-pi-profinet",
      "mod-etg-ethercat"
    ]
  },
  "modules/positioning-security": {
    "id": "positioning-security",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "GNSS 用卫星信号提供位置、导航与授时；设备内部再用 NTP 或 PTP 分发时间、用安全启动建立信任链、用带恢复与回滚的 OTA 修补漏洞。它们共同构成联网节点的时空基准与生命周期安全基础。",
      "en": "GNSS provides position, navigation and timing from satellite signals; inside a device, NTP or PTP distributes time, secure boot builds a chain of trust, and OTA with recovery and rollback fixes vulnerabilities. Together they form the time-space reference and lifecycle-security foundation of a connected node."
    },
    "sections": [
      {
        "id": "gnss-pnt",
        "title": {
          "zh": "GNSS：位置与时间",
          "en": "GNSS: position and time"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "全球导航卫星系统（GNSS）由提供全球定位、导航与授时服务的卫星星座组成，包括 GPS、Galileo、GLONASS 和 BeiDou。卫星播发测距与时间信号，接收机据此解算位置与时间；例如 GPS 的空间段名义上由 24 颗工作卫星组成，单向播发卫星位置与时间。GNSS 性能可按精度、完整性、连续性和可用性评估，并可通过星基增强系统改善。",
              "en": "Global Navigation Satellite Systems (GNSS) are satellite constellations providing worldwide positioning, navigation and timing, including GPS, Galileo, GLONASS and BeiDou. Satellites broadcast ranging and timing signals from which receivers derive position and time; for example, the GPS space segment nominally has 24 operating satellites broadcasting satellite position and time one-way. GNSS performance can be assessed by accuracy, integrity, continuity and availability, and can be improved with satellite-based augmentation systems."
            },
            "cites": [
              "mod-euspa-gnss",
              "mod-gps-gov"
            ]
          }
        ]
      },
      {
        "id": "time-sync",
        "title": {
          "zh": "时间同步：NTP 与 PTP",
          "en": "Time sync: NTP and PTP"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "在网络内部，NTP 与 PTP 负责把时间分发到各设备。NTP 客户端与服务器交换时间戳，用四个时间戳计算时钟偏差与往返时延，并通过滤波与时钟调整减小误差；RFC 5905 指出其在良好条件下可达数十微秒级，实际精度取决于网络与实现。IEEE 1588 PTP 面向分组网络中的测量与控制系统，可在异构网络中实现亚微秒级同步，在精心设计的网络中甚至可达到亚纳秒级时间传递。两者的主时钟都可以溯源到 GNSS 等外部时间基准。",
              "en": "Inside a network, NTP and PTP distribute time to devices. An NTP client and server exchange timestamps, using four of them to compute clock offset and round-trip delay, then filter and adjust the clock to reduce error; RFC 5905 notes accuracy at the tens-of-microseconds level under good conditions, with actual precision depending on network and implementation. IEEE 1588 PTP targets networked measurement and control systems, achieving sub-microsecond synchronization across heterogeneous clocks and, in properly designed networks, sub-nanosecond time transfer. Both NTP primary servers and PTP grandmasters can be traceable to an external reference such as GNSS."
            },
            "cites": [
              "mod-rfc5905",
              "mod-ieee1588"
            ]
          }
        ]
      },
      {
        "id": "secure-boot",
        "title": {
          "zh": "安全启动：建立信任链",
          "en": "Secure boot: building a chain of trust"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "安全启动确保设备只执行被授权的固件。NIST SP 800-193 将平台固件韧性归结为保护固件不被未授权修改、检测篡改并快速恢复；典型实现依赖硬件信任根。以 ESP32-S3 为例：ROM 验证二级引导程序的签名，二级引导程序再验证应用镜像；公钥摘要烧录在 eFuse 中，启动和 OTA 时都会校验，验证失败则中止启动或回退到其他有效镜像。",
              "en": "Secure boot ensures a device runs only authorized firmware. NIST SP 800-193 frames platform firmware resiliency as protecting firmware against unauthorized changes, detecting tampering and recovering quickly; typical implementations rely on a hardware root of trust. On the ESP32-S3, for example, ROM verifies the second-stage bootloader signature and that bootloader verifies the application; public-key digests are stored in eFuse, checks run at boot and OTA, and failure stops the boot or falls back to another valid image."
            },
            "cites": [
              "mod-nist-sp800-193",
              "mod-esp-secureboot",
              "mod-rfc9019"
            ]
          }
        ]
      },
      {
        "id": "ota",
        "title": {
          "zh": "OTA：可靠地远程更新",
          "en": "OTA: reliable remote updates"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "OTA 把更新变成远程操作，也把风险带到设备上。RFC 9019 的物联网固件更新架构要求对固件镜像和清单做真实性与完整性保护（机密性可选），清单记录版本、适用设备与存储位置，并需要备用镜像或恢复镜像应对失败。ESP32-S3 的 OTA 把新应用写入空闲 OTA 分区，校验并切换启动分区；若新应用在确认前崩溃、复位或掉电，引导程序会回滚到上一可用版本，安全版本计数还可阻止降级到旧的安全版本。",
              "en": "OTA turns updates into remote operations and brings risk onto the device. RFC 9019's IoT firmware update architecture requires authenticity and integrity protection for firmware images and manifests (confidentiality is optional), manifests that record version, applicable devices and storage location, and backup or recovery images to handle failure. ESP32-S3 OTA writes the new application into a free OTA slot, verifies it and switches the boot partition; if the new application crashes, resets or loses power before confirmation, the bootloader rolls back to the previous working version, and security-version counting can also block downgrade to an older security version."
            },
            "cites": [
              "mod-rfc9019",
              "mod-esp-ota"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "GNSS 与授时事实来自 GPS.gov、EUSPA 官方页面及 RFC 5905、IEEE 1588-2019 标准页；精度是原文在特定条件下的表述，不代表任意部署的实测值。",
          "en": "GNSS and timing facts come from GPS.gov, EUSPA and the RFC 5905 and IEEE 1588-2019 standards pages; accuracy figures are statements made under specified conditions and do not represent measurements in arbitrary deployments."
        },
        "cites": [
          "mod-gps-gov",
          "mod-euspa-gnss",
          "mod-rfc5905",
          "mod-ieee1588"
        ]
      },
      {
        "text": {
          "zh": "安全启动与 OTA 的通用原则来自 NIST SP 800-193 与 RFC 9019（Informational，非标准跟踪）；芯片级流程以 Espressif ESP32-S3 官方文档为例，属单一厂商实现，不能直接等同于所有平台的能力。",
          "en": "General secure-boot and OTA principles come from NIST SP 800-193 and RFC 9019 (Informational, not Standards Track); the chip-level flow is illustrated by Espressif ESP32-S3 official documentation, a single-vendor implementation that cannot be equated with every platform's capabilities."
        },
        "cites": [
          "mod-nist-sp800-193",
          "mod-rfc9019",
          "mod-esp-secureboot",
          "mod-esp-ota"
        ]
      },
      {
        "text": {
          "zh": "本条目未断言任何具体产品的抗攻击能力或安全认证；安全启动与安全 OTA 还需要密钥管理、调试接口管理等配套措施，本条目不构成安全评估。",
          "en": "This entry asserts no specific product's resistance to attack or security certification; secure boot and secure OTA also require supporting measures such as key management and debug-interface management, and this entry is not a security assessment."
        },
        "cites": []
      }
    ],
    "sources": [
      "mod-gps-gov",
      "mod-euspa-gnss",
      "mod-rfc5905",
      "mod-ieee1588",
      "mod-nist-sp800-193",
      "mod-rfc9019",
      "mod-esp-secureboot",
      "mod-esp-ota"
    ]
  },
  "software/bare-metal-rtos-linux": {
    "id": "bare-metal-rtos-linux",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "裸机、RTOS 与嵌入式 Linux 的分界，不在于芯片大小，而在于是否需要操作系统来管理并发、内存与设备。越往上，抽象与生态越丰富，启动时间、内存开销与可预测性约束也不同。",
      "en": "The boundary between bare metal, an RTOS and embedded Linux is not chip size but whether an operating system is needed to manage concurrency, memory and devices. Moving up brings richer abstractions and ecosystems, with different startup-time, memory and predictability constraints."
    },
    "sections": [
      {
        "id": "bare-metal",
        "title": {
          "zh": "裸机：没有操作系统的程序",
          "en": "Bare metal: a program without an OS"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "裸机程序直接运行在硬件上，不需要操作系统。Arm 文档指出，裸机映像可由启动代码复制或解压已初始化的数据，并把 .bss 清零。典型的 Cortex-M 启动文件包含向量表、初始栈指针和复位处理函数：复位后进入 Reset_Handler，先执行 SystemInit 之类的平台初始化，再把控制权交给 C 运行库完成初始化并调用 main()。此后应用通常以主循环配合中断服务程序直接操作硬件。",
              "en": "A bare-metal program runs directly on hardware, without an operating system. Arm documentation notes that bare-metal startup copies or decompresses initialized data and zeros .bss. A typical Cortex-M startup file contains the vector table, initial stack pointer and reset handler: after reset the CPU enters Reset_Handler, which performs platform initialization such as SystemInit, then hands control to the C runtime to initialize and call main(). The application then typically uses a main loop plus interrupt handlers to operate the hardware directly."
            },
            "cites": [
              "sw-arm-baremetal",
              "sw-cmsis-startup"
            ]
          }
        ]
      },
      {
        "id": "rtos",
        "title": {
          "zh": "RTOS：把并发交给内核",
          "en": "RTOS: handing concurrency to a kernel"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "当设备同时处理多个外设、协议栈和定时任务时，裸机的前后台结构会变得难以维护。RTOS 以很小的体积提供任务、调度、同步与通信、定时器和内存管理等服务。FreeRTOS 的文档把 RTOS 描述为体积小、确定性强的操作系统，常用于必须在严格时限内响应外部事件的系统；Zephyr 是可裁剪的开源 RTOS，覆盖从资源受限微控制器到多核 64 位处理器，并在有内存保护硬件的平台上支持用户态和内存域隔离。",
              "en": "When a device handles several peripherals, protocol stacks and timed jobs at once, bare-metal foreground/background code becomes hard to maintain. An RTOS provides tasks, scheduling, synchronization and communication, timers and memory management in a small footprint. FreeRTOS documentation describes an RTOS as small and deterministic, used where external events must be answered within strict timing limits; Zephyr is a configurable open-source RTOS ranging from resource-constrained microcontrollers to multicore 64-bit processors, supporting user mode and memory-domain isolation where memory-protection hardware exists."
            },
            "cites": [
              "sw-freertos-fundamentals",
              "sw-zephyr-intro"
            ]
          }
        ]
      },
      {
        "id": "embedded-linux",
        "title": {
          "zh": "嵌入式 Linux：完整操作系统",
          "en": "Embedded Linux: a full operating system"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "嵌入式 Linux 运行完整的 Linux 内核，具备进程与线程、虚拟地址空间、页表、调度器、驱动模型、文件系统与网络协议栈等能力。内核文档以虚拟内存区域（VMA）描述进程地址空间，并用页表把虚拟地址映射到物理地址，这是进程隔离与大型应用的基础。它的代价是更复杂的启动链和更大的内存、存储需求；对硬实时要求严格的场景，还需评估 PREEMPT_RT 等实时配置。",
              "en": "Embedded Linux runs the full Linux kernel, with processes and threads, virtual address spaces, page tables, schedulers, a driver model, filesystems and a network stack. Kernel documentation describes process address spaces through virtual memory areas (VMAs) and maps virtual to physical addresses with page tables, the basis of process isolation and large applications. The cost is a more complex boot chain and larger memory and storage needs; for hard real-time requirements, real-time configurations such as PREEMPT_RT must be evaluated."
            },
            "cites": [
              "sw-linux-mm-index",
              "sw-linux-process-addrs",
              "sw-linux-sched-man"
            ]
          }
        ]
      },
      {
        "id": "drawing-the-boundary",
        "title": {
          "zh": "如何划界",
          "en": "Drawing the boundary"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "裸机：功能单一、RAM/Flash 很少、对启动时间和中断延迟要求极致，且能自行管理并发。",
                  "en": "Bare metal: a single-purpose device with very little RAM/flash, extreme startup or interrupt-latency needs, and a team able to manage concurrency directly."
                },
                "cites": [
                  "sw-arm-baremetal",
                  "sw-cmsis-startup"
                ]
              },
              {
                "text": {
                  "zh": "RTOS：需要多任务并发、确定性响应、中间件与驱动复用，但资源预算仍属微控制器级别。",
                  "en": "RTOS: multi-task concurrency, deterministic response and reuse of middleware and drivers are needed, while the resource budget is still microcontroller-class."
                },
                "cites": [
                  "sw-freertos-fundamentals",
                  "sw-zephyr-intro"
                ]
              },
              {
                "text": {
                  "zh": "嵌入式 Linux：需要复杂网络、文件系统、显示或大量现成软件，硬件也有足够内存、存储与算力。",
                  "en": "Embedded Linux: complex networking, filesystems, displays or a large body of existing software are required, and the hardware has enough memory, storage and compute."
                },
                "cites": [
                  "sw-linux-mm-index",
                  "sw-linux-process-addrs",
                  "sw-linux-sched-man"
                ]
              },
              {
                "text": {
                  "zh": "边界并不绝对：RTOS 可提供 POSIX 兼容层，Linux 也可启用实时抢占补丁；应以最坏响应时间、资源预算与可维护性为依据，而非只看主频。",
                  "en": "The boundary is not absolute: an RTOS can offer a POSIX compatibility layer and Linux can enable real-time preemption; judge by worst-case response time, resource budget and maintainability, not clock speed alone."
                },
                "cites": [
                  "sw-zephyr-intro",
                  "sw-linux-sched-man"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "裸机定义、.data/.bss 初始化与 CMSIS 启动流程取自 Arm 官方文档；FreeRTOS 官网正文为脚本渲染，抓取时无正文，RTOS 的定位依据其官方页面的搜索摘要。",
          "en": "The bare-metal definition, .data/.bss initialization and CMSIS startup flow come from official Arm documentation. The FreeRTOS page is script-rendered and returned no body text; the RTOS positioning relies on search excerpts of its official page."
        },
        "cites": [
          "sw-arm-baremetal",
          "sw-cmsis-startup",
          "sw-freertos-fundamentals"
        ]
      },
      {
        "text": {
          "zh": "Zephyr 与 Linux 内核文档为直接抓取；PREEMPT_RT 与调度策略的描述来自 Linux man-pages 6.20。",
          "en": "Zephyr and Linux kernel documentation pages were fetched directly; the PREEMPT_RT and scheduling-policy description comes from Linux man-pages 6.20."
        },
        "cites": [
          "sw-zephyr-intro",
          "sw-linux-mm-index",
          "sw-linux-process-addrs",
          "sw-linux-sched-man"
        ]
      },
      {
        "text": {
          "zh": "三者的成本与选型建议是综合官方定位的工程归纳，并非基准测试；未给出或比较具体启动时间、内存占用与最坏响应时间。",
          "en": "The cost and selection guidance is an engineering synthesis of official positioning, not a benchmark; no specific boot time, memory footprint or worst-case response time is given or compared."
        },
        "cites": []
      }
    ],
    "sources": [
      "sw-arm-baremetal",
      "sw-cmsis-startup",
      "sw-freertos-fundamentals",
      "sw-zephyr-intro",
      "sw-linux-mm-index",
      "sw-linux-process-addrs",
      "sw-linux-sched-man"
    ]
  },
  "software/task-scheduling": {
    "id": "task-scheduling",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "调度的核心问题是：当多个任务和中断同时想用 CPU 时，谁先运行、何时被打断、最坏要等多久。RTOS 通常用优先级抢占保证关键任务及时运行；Linux 则在公平调度之外提供实时策略与带宽控制。",
      "en": "Scheduling asks who runs when several tasks and interrupts want the CPU, when they are pre-empted, and how long the worst-case wait is. RTOSes typically use priority pre-emption to run critical tasks promptly; Linux adds real-time policies and bandwidth control to fair scheduling."
    },
    "sections": [
      {
        "id": "interrupts-and-tasks",
        "title": {
          "zh": "中断与任务",
          "en": "Interrupts and tasks"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "中断是硬件触发的异常，会打断正在运行的任务。Zephyr 文档指出，只要中断未被屏蔽，ISR 可以随时抢占当前线程，协作线程也不例外；从中断返回线程上下文时是调度点，内核需要保存当前寄存器并在之后恢复。因此 ISR 应尽量短，把耗时处理交给任务完成。",
              "en": "An interrupt is a hardware-triggered exception that pre-empts the running task. Zephyr documentation notes that an ISR can pre-empt the current thread at any time unless interrupts are masked, even a cooperative thread; returning from the ISR to a thread is a reschedule point at which registers are saved and later restored. ISRs should therefore be short, with time-consuming work deferred to tasks."
            },
            "cites": [
              "sw-zephyr-scheduling"
            ]
          }
        ]
      },
      {
        "id": "rtos-priorities-and-slices",
        "title": {
          "zh": "RTOS：优先级与时间片",
          "en": "RTOS: priorities and time slices"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "FreeRTOS 与 Zephyr 的调度都以优先级为核心：调度器从就绪任务中选优先级最高者运行，更高优先级任务就绪时可抢占当前任务。FreeRTOS 默认采用固定优先级抢占式调度，并让同优先级任务按系统节拍轮转时间片；Zephyr 区分协作线程与可抢占线程，协作线程主动让出或阻塞前不会被同优先级或低优先级线程抢占，可抢占线程则可按时间片在同级线程间轮转。",
              "en": "Both FreeRTOS and Zephyr schedule around priorities: the scheduler runs the highest-priority ready task, and a higher-priority task becoming ready can pre-empt the current one. FreeRTOS defaults to fixed-priority pre-emptive scheduling and rotates equal-priority tasks by time slice at each tick. Zephyr distinguishes cooperative from pre-emptible threads: a cooperative thread is not pre-empted by equal- or lower-priority threads until it yields or blocks, while pre-emptible threads can rotate with peers by time slice."
            },
            "cites": [
              "sw-freertos-scheduling",
              "sw-zephyr-scheduling"
            ]
          }
        ]
      },
      {
        "id": "linux-scheduling-policies",
        "title": {
          "zh": "Linux 的调度策略",
          "en": "Linux scheduling policies"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Linux 需要同时兼顾吞吐和延迟敏感型负载。内核文档显示，Linux 6.6 起转向 EEVDF 调度器，在同等优先级的可运行任务之间公平分配 CPU，并以虚拟截止时间选择任务，延迟敏感任务可请求更短的时间片。Linux 还提供 SCHED_FIFO、SCHED_RR 与 SCHED_DEADLINE 等实时策略：手册页说明实时线程优先级为 1 至 99，高于普通线程，SCHED_DEADLINE 用 Runtime、Deadline、Period 描述任务并执行接纳检查。PREEMPT_RT 已并入主线，用于降低最坏调度延迟。",
              "en": "Linux must serve both throughput and latency-sensitive workloads. Kernel documentation shows that Linux moved to the EEVDF scheduler from version 6.6, distributing CPU fairly among runnable tasks of equal priority and picking tasks by virtual deadline, while latency-sensitive tasks can request shorter slices. Linux also offers real-time policies such as SCHED_FIFO, SCHED_RR and SCHED_DEADLINE: the man page says real-time threads have priorities 1 to 99, above normal threads, and SCHED_DEADLINE describes jobs with Runtime, Deadline and Period and performs admission control. PREEMPT_RT is integrated into mainline to reduce worst-case scheduling latency."
            },
            "cites": [
              "sw-linux-sched-eevdf",
              "sw-linux-sched-man"
            ]
          }
        ]
      },
      {
        "id": "real-time-difficulty",
        "title": {
          "zh": "实时性难在哪",
          "en": "Where real-time gets hard"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "实时不等于跑得快，而是每个任务都要在截止时间前完成。Linux 内核文档把实时调度描述为对确定性的追求：通过预算给实时任务组保留可依赖的 CPU 带宽，并默认给非实时任务留出 5% 的 CPU 时间，避免失控的实时任务锁死系统。仅靠优先级调度并不能保证截止时间；过长的 ISR、关中断临界区、阻塞、优先级反转、中断风暴和缓存抖动都会拉大最坏响应时间。工程上需要测量最坏执行时间、中断延迟和调度延迟，并做可调度性分析。",
              "en": "Real-time does not mean fast; it means every task finishes before its deadline. Linux kernel documentation frames real-time scheduling as a pursuit of determinism: budgets reserve dependable CPU bandwidth for real-time groups, and by default 5 percent of CPU time is left for non-real-time tasks so a runaway real-time task cannot lock up the system. Priority scheduling alone does not guarantee deadlines: long ISRs, interrupt-disabled critical sections, blocking, priority inversion, interrupt storms and cache jitter all inflate worst-case response time. Engineering practice requires measuring worst-case execution time, interrupt latency and scheduling latency, then performing schedulability analysis."
            },
            "cites": [
              "sw-linux-rt-group",
              "sw-zephyr-scheduling",
              "sw-linux-sched-man"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "RTOS 行为取自 FreeRTOS 与 Zephyr 官方文档；FreeRTOS 页面为脚本渲染，直接抓取无正文，调度表述由官方页面搜索摘要核对。",
          "en": "RTOS behaviour comes from official FreeRTOS and Zephyr documentation. The FreeRTOS page is script-rendered and returned no body text; scheduling statements were checked via search excerpts of the official page."
        },
        "cites": [
          "sw-freertos-scheduling",
          "sw-zephyr-scheduling"
        ]
      },
      {
        "text": {
          "zh": "Linux 调度事实取自内核文档与 Linux man-pages；man-pages 属权威手册文档而非内核源码，具体行为随内核版本与配置而变。",
          "en": "Linux scheduling facts come from kernel documentation and Linux man-pages; the man-pages are authoritative manual documentation, not kernel source, and specific behaviour varies with kernel version and configuration."
        },
        "cites": [
          "sw-linux-sched-eevdf",
          "sw-linux-sched-man",
          "sw-linux-rt-group"
        ]
      },
      {
        "text": {
          "zh": "优先级反转、最坏响应时间与可调度性分析属通用工程实践的综合说明；来源支持确定性、带宽预留与接纳控制，但未给出或验证具体最坏延迟数值。",
          "en": "Priority inversion, worst-case response time and schedulability analysis are general engineering synthesis; the sources support determinism, bandwidth reservation and admission control but provide no measured worst-case latency values."
        },
        "cites": []
      }
    ],
    "sources": [
      "sw-freertos-scheduling",
      "sw-zephyr-scheduling",
      "sw-linux-sched-eevdf",
      "sw-linux-sched-man",
      "sw-linux-rt-group"
    ]
  },
  "software/memory-debug": {
    "id": "memory-debug",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "嵌入式系统的栈和堆空间有限，越界写、悬空指针与栈溢出常以随机崩溃的形式出现。有效调试依赖把崩溃现场（故障状态、PC、栈回溯）与内存布局、符号信息对应起来。",
      "en": "Embedded systems have small stacks and heaps, and out-of-bounds writes, dangling pointers and stack overflows often surface as random crashes. Effective debugging means matching the crash scene (fault status, PC, backtrace) to the memory layout and symbol information."
    },
    "sections": [
      {
        "id": "stack-and-heap",
        "title": {
          "zh": "栈与堆",
          "en": "Stack and heap"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "栈用于保存函数调用的返回地址、局部变量，以及任务被切换或中断打断时的现场；RTOS 中每个任务通常有自己的栈。堆用于运行时动态分配，例如 FreeRTOS 内核提供 heap_1 至 heap_5 等多种堆管理实现。两者空间都有限：栈溢出多因递归过深或局部数组过大，堆问题多来自越界写、释放后使用、重复释放或分配与释放不匹配。",
              "en": "The stack holds function return addresses, local variables and the context saved when a task is switched or interrupted; in an RTOS each task typically has its own stack. The heap serves dynamic allocation at run time; FreeRTOS, for example, offers several heap management schemes from heap_1 to heap_5. Both are limited: stack overflow usually comes from deep recursion or large local arrays, while heap bugs commonly come from out-of-bounds writes, use-after-free, double-free or mismatched allocation and release."
            },
            "cites": [
              "sw-zephyr-scheduling",
              "sw-freertos-memory",
              "sw-freertos-stackoverflow",
              "sw-clang-asan"
            ]
          }
        ]
      },
      {
        "id": "detecting-overflows",
        "title": {
          "zh": "溢出如何被发现",
          "en": "How overflows are detected"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "栈溢出不一定立即崩溃。FreeRTOS 提供两种可选检查：上下文切换时检查栈指针是否越界，以及检查有效栈区末 16 字节的已知模式是否被覆盖；它提醒检查仅适用于内存映射不分段的架构，且某些处理器可能在钩子执行前就已触发异常。Zephyr 则结合软硬件手段：用户态越界会被内存保护硬件拦截；硬件栈保护、只读保护区域会在溢出时触发错误，但不能保证数据未受损；软件哨兵值在中断退出时抽查，检测可能滞后；编译器栈金丝雀在函数返回时检查当前栈帧。ESP-IDF 对栈溢出、栈粉碎和堆损坏也会给出相应报错。",
              "en": "Stack overflow does not always crash immediately. FreeRTOS offers two optional checks: testing at context switch whether the stack pointer has left the stack bounds, and checking whether a known pattern in the last 16 bytes of the valid stack area was overwritten. It notes that these checks apply only to architectures without segmented memory maps and that some processors may fault before the hook runs. Zephyr combines hardware and software measures: user-mode overruns are stopped by memory protection; hardware stack protection or read-only guard regions trigger an error on overflow but cannot guarantee data is intact; a software sentinel is sampled at interrupt exit, so detection can be delayed; compiler stack canaries check the current frame at function return. ESP-IDF also reports stack overflow, stack smashing and corrupt heap."
            },
            "cites": [
              "sw-freertos-stackoverflow",
              "sw-zephyr-fatal",
              "sw-esp-fatal"
            ]
          }
        ]
      },
      {
        "id": "reading-the-crash",
        "title": {
          "zh": "读崩溃现场",
          "en": "Reading the crash scene"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "崩溃后先读处理器报告的故障原因和寄存器。Armv8-M 中，可配置的 MemManage、BusFault、UsageFault 可能升级为 HardFault，此时 HardFault 状态寄存器的 FORCED 位指示故障来自其他可配置故障，应进一步检查可配置故障状态寄存器 CFSR。ESP-IDF 的 panic 处理会打印异常原因、寄存器和 PC:SP 回溯；例如 LoadProhibited 或 StoreProhibited 常表示非法读写，EXCVADDR 给出访问地址：为 0 或接近 0 多与空指针有关，其他异常值则可能来自未初始化或已损坏的指针。用带调试符号的 ELF 把 PC 还原为函数、文件和行号，是定位根因的第一步。",
              "en": "After a crash, first read the fault cause and registers reported by the processor. On Armv8-M, configurable MemManage, BusFault or UsageFault may escalate to HardFault; the HardFault Status Register's FORCED bit then says the fault came from a configurable fault, so the Configurable Fault Status Register (CFSR) should be examined next. ESP-IDF's panic handler prints the exception cause, registers and a PC:SP backtrace; LoadProhibited or StoreProhibited usually mean an illegal read or write, and EXCVADDR gives the accessed address: zero or near-zero often relates to a null pointer, while other odd values may come from an uninitialized or corrupted pointer. Decoding PCs to function, file and line with a debug-symbol ELF is the first step to the root cause."
            },
            "cites": [
              "sw-arm-fault",
              "sw-esp-fatal"
            ]
          }
        ]
      },
      {
        "id": "tools-and-limits",
        "title": {
          "zh": "工具与边界",
          "en": "Tools and limits"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "在主机或资源较丰富的系统上，AddressSanitizer 可检测堆、栈和全局变量的越界访问，以及释放后使用、重复释放等错误；但典型减速约 2 倍，栈内存占用最多可增至约 3 倍，官方明确其运行库不用于生产可执行文件，支持平台也不含裸机 MCU。资源受限设备更依赖 MPU 保护、栈金丝雀、栈哨兵、栈使用分析、代码审查与静态分析。工具只能报告检测到的现象，修复仍需回到缓冲区边界、对象生命周期与并发访问。",
              "en": "On a host or a richer system, AddressSanitizer detects out-of-bounds accesses to heap, stack and globals, plus use-after-free, double-free and similar errors; typical slowdown is about 2x, stack use can grow up to about 3x, its runtime is explicitly not meant for production executables, and its supported platforms exclude bare-metal MCUs. Resource-constrained devices rely more on MPU protection, stack canaries, stack sentinels, stack-usage analysis, code review and static analysis. Tools report only what they detect; fixing still means checking buffer bounds, object lifetimes and concurrent access."
            },
            "cites": [
              "sw-clang-asan",
              "sw-zephyr-fatal",
              "sw-freertos-stackoverflow"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "栈溢出检测来自 FreeRTOS 与 Zephyr 官方文档；ESP-IDF 的异常名和寄存器（如 EXCVADDR）属于 ESP32-S3（Xtensa），不是 Arm Cortex-M 的通用名称。",
          "en": "Stack-overflow detection comes from official FreeRTOS and Zephyr documentation; ESP-IDF exception names and registers such as EXCVADDR belong to ESP32-S3 (Xtensa) and are not generic Arm Cortex-M names."
        },
        "cites": [
          "sw-freertos-stackoverflow",
          "sw-zephyr-fatal",
          "sw-esp-fatal"
        ]
      },
      {
        "text": {
          "zh": "Armv8-M 的故障升级与 HFSR、CFSR 说明取自 Arm 官方文档的搜索摘要；该页直接抓取只返回标题，未逐位核对寄存器定义。",
          "en": "The Armv8-M fault-escalation and HFSR/CFSR explanation comes from search excerpts of official Arm documentation; direct fetch returned only the title, so register definitions were not checked bit by bit."
        },
        "cites": [
          "sw-arm-fault"
        ]
      },
      {
        "text": {
          "zh": "AddressSanitizer 的检测范围、开销与平台限制来自 Clang 官方文档；未在 MCU 上实测，也不声称它可直接用于裸机目标。",
          "en": "AddressSanitizer's detection scope, overhead and platform limits come from official Clang documentation; it was not tested on an MCU here, and this entry does not claim it works directly on bare-metal targets."
        },
        "cites": [
          "sw-clang-asan"
        ]
      }
    ],
    "sources": [
      "sw-zephyr-scheduling",
      "sw-freertos-memory",
      "sw-freertos-stackoverflow",
      "sw-zephyr-fatal",
      "sw-esp-fatal",
      "sw-arm-fault",
      "sw-clang-asan"
    ]
  },
  "software/build-toolchain": {
    "id": "build-toolchain",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "从源代码到可启动固件，要经过预处理、编译、汇编、链接和启动代码准备；启动文件把 CPU 复位后的环境准备好，链接脚本决定代码与数据放在哪块存储，构建系统则负责可重复地组织这些步骤。",
      "en": "From source code to bootable firmware, preprocessing, compilation, assembly, linking and startup preparation all matter. Startup code sets up the environment after CPU reset, the linker script places code and data in memory, and the build system organizes these steps reproducibly."
    },
    "sections": [
      {
        "id": "startup-after-reset",
        "title": {
          "zh": "启动：复位之后",
          "en": "Startup: after reset"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "以 Arm Cortex-M 与 CMSIS 为例，启动文件定义向量表：第一项是主栈指针初值，第二项是复位处理函数 Reset_Handler，其后是各异常与中断入口。复位后 CPU 从向量表取得初始栈指针并进入 Reset_Handler，先调用 SystemInit() 做平台初始化，再把控制权交给 C 运行库完成初始化并调用 main()。带初值的 .data 段在启动时从非易失存储器复制或解压到 RAM，.bss 段则被清零。",
              "en": "On Arm Cortex-M with CMSIS, for example, the startup file defines the vector table: the first entry is the initial main stack pointer, the second is the reset handler Reset_Handler, followed by exception and interrupt entries. After reset the CPU loads the initial stack pointer from the vector table and enters Reset_Handler, which calls SystemInit() for platform initialization and then hands control to the C runtime to initialize and call main(). Initialized .data is copied or decompressed from non-volatile memory to RAM at startup, while .bss is zeroed."
            },
            "cites": [
              "sw-cmsis-startup",
              "sw-arm-baremetal"
            ]
          }
        ]
      },
      {
        "id": "compiler-stages",
        "title": {
          "zh": "编译器：四个阶段",
          "en": "Compiler: four stages"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "GCC 文档把编译分为预处理、编译、汇编和链接四个阶段，并允许在中途停止：-E 只做预处理，-S 生成汇编，-c 生成目标文件而不链接，最后把多个目标文件合并为可执行文件。嵌入式开发使用交叉编译器，还需要目标架构、指令集、优化与调试信息等选项；这些选项必须与启动文件、链接脚本和运行库匹配，否则即使编译通过，也可能链接失败或运行异常。",
              "en": "GCC documentation divides compilation into preprocessing, compilation proper, assembly and linking, and lets it stop along the way: -E preprocesses only, -S emits assembly, -c produces object files without linking, and linking combines objects into an executable. Embedded development uses a cross-compiler and also needs target architecture, instruction-set, optimization and debug-information options; these must match the startup files, linker script and runtime libraries, or the build may fail to link or misbehave even after compiling."
            },
            "cites": [
              "sw-gcc-overall",
              "sw-cmsis-startup"
            ]
          }
        ]
      },
      {
        "id": "linker-script",
        "title": {
          "zh": "链接脚本：内存地图",
          "en": "Linker script: the memory map"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "链接脚本描述输入段如何映射到输出段，并控制输出文件的内存布局。GNU ld 每次链接都使用脚本，默认脚本内置在链接器中，-T 可指定自定义脚本替换它。MEMORY 命令声明目标存储区域的位置、大小与属性，SECTIONS 命令把 .text、.rodata、.data、.bss 等段放入指定区域并设置符号；若区域过满，链接器会警告或报错。因此链接脚本是表达 Flash/RAM 约束、启动地址与段布局的核心文件。",
              "en": "A linker script maps input sections into output sections and controls the output file's memory layout. GNU ld uses a script for every link; a default is built into the linker, and -T supplies a custom replacement. The MEMORY command declares the location, size and attributes of target memory regions, and the SECTIONS command places sections such as .text, .rodata, .data and .bss into those regions and sets symbols; when a region overflows, the linker warns or errors. The linker script is therefore the central file for expressing Flash/RAM limits, boot addresses and section layout."
            },
            "cites": [
              "sw-gnu-ld-scripts",
              "sw-gnu-ld-memory"
            ]
          }
        ]
      },
      {
        "id": "build-systems",
        "title": {
          "zh": "构建系统：组织流程",
          "en": "Build systems: orchestrating the flow"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "构建系统负责在源码、配置或工具链变化时重新调用正确的工具和选项。CMake 从 CMakeLists.txt 读取目标及其依赖关系，再为 Make、Ninja 或 IDE 生成对应构建文件。Zephyr 是具体例子：它以 CMake 为构建系统，用 Kconfig 选择软件功能、用 devicetree 描述硬件，把应用与内核编译成单一二进制，并由 west 管理构建、烧录与调试。",
              "en": "A build system invokes the right tools and options again when source, configuration or the toolchain changes. CMake reads targets and their dependencies from CMakeLists.txt and generates corresponding build files for Make, Ninja or an IDE. Zephyr is a concrete example: it uses CMake as its build system, Kconfig to select software features and devicetree to describe hardware, compiles the application and kernel into a single binary, and uses west to manage building, flashing and debugging."
            },
            "cites": [
              "sw-cmake",
              "sw-zephyr-intro"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "启动文件与向量表来自 CMSIS 官方文档；.data 复制与 .bss 清零来自 Arm Compiler 官方文档的搜索摘要，该页面 URL 在抓取时重定向到 Arm 支持站点，正文未直接抓取。",
          "en": "Startup files and the vector table come from official CMSIS documentation; .data copying and .bss zeroing come from search excerpts of official Arm Compiler documentation, whose URL redirected to Arm's support site during fetch, so the body was not retrieved directly."
        },
        "cites": [
          "sw-cmsis-startup",
          "sw-arm-baremetal"
        ]
      },
      {
        "text": {
          "zh": "GCC 四阶段、GNU ld 的 -T、MEMORY、SECTIONS 语义与 CMake 的生成器模型分别来自 GCC、GNU ld 与 CMake 官方文档，均已直接抓取。",
          "en": "The GCC four stages, GNU ld's -T, MEMORY and SECTIONS semantics and CMake's generator model come from official GCC, GNU ld and CMake documentation, all fetched directly."
        },
        "cites": [
          "sw-gcc-overall",
          "sw-gnu-ld-scripts",
          "sw-gnu-ld-memory",
          "sw-cmake"
        ]
      },
      {
        "text": {
          "zh": "Zephyr 的构建流程取自其官方介绍；未对任何具体厂商 MCU 或 SDK 验证命令，实际选项、默认链接脚本与启动文件随工具链版本变化。",
          "en": "Zephyr's build flow comes from its official introduction; no vendor-specific MCU or SDK commands were verified, and actual options, default linker scripts and startup files vary with the toolchain version."
        },
        "cites": [
          "sw-zephyr-intro"
        ]
      }
    ],
    "sources": [
      "sw-cmsis-startup",
      "sw-arm-baremetal",
      "sw-gcc-overall",
      "sw-gnu-ld-scripts",
      "sw-gnu-ld-memory",
      "sw-cmake",
      "sw-zephyr-intro"
    ]
  },
  "software/debug-trace": {
    "id": "debug-trace",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "JTAG/SWD 让调试器暂停 CPU 并读写寄存器与内存；日志、SWO/ITM 与 ETM 追踪在系统运行时记录事件流；把故障现场的地址还原为函数和行号，再结合追踪还原执行路径，是定位嵌入式崩溃的主线。",
      "en": "JTAG/SWD lets a debugger halt the CPU and read or write registers and memory; logging, SWO/ITM and ETM tracing record event streams while the system runs. Decoding the crash scene's addresses back to functions and lines, then using trace to reconstruct the execution path, is the main line of embedded crash localization."
    },
    "sections": [
      {
        "id": "debug-interfaces",
        "title": {
          "zh": "调试接口：JTAG 与 SWD",
          "en": "Debug interfaces: JTAG and SWD"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "JTAG 与 SWD 是调试器访问芯片调试逻辑的物理接口。SWD 用一根双向数据线 SWDIO 和一根时钟线 SWCLK 取代多线 JTAG，同样提供访问调试寄存器与内存、控制 CPU 运行的能力；SEGGER 文档指出 SWD 与 JTAG 可复用引脚，SWO 是可选的一根输出线。调试探针经调试访问端口（DAP）访问目标，设置断点、单步、复位和停止 CPU，许多 Cortex-M 还通过 SWO 输出 ITM 软件事件与 DWT 数据观察点信息。",
              "en": "JTAG and SWD are the physical interfaces through which a debugger accesses a chip's debug logic. SWD replaces multi-wire JTAG with one bidirectional data line, SWDIO, and one clock, SWCLK, while providing the same access to debug registers and memory and control of CPU execution; SEGGER documentation notes that SWD and JTAG can share pins and that SWO is an optional single output line. A debug probe reaches the target through the Debug Access Port (DAP) to set breakpoints, single-step, reset and halt the CPU, and many Cortex-M devices also send ITM software events and DWT data-watchpoint information over SWO."
            },
            "cites": [
              "sw-arm-adi",
              "sw-segger-interface"
            ]
          }
        ]
      },
      {
        "id": "logging-and-rtt",
        "title": {
          "zh": "日志与实时传输",
          "en": "Logging and real-time transfer"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "日志记录离散事件与状态。Zephyr 的日志 API 默认采用延迟处理：调用点先快速入队，格式化与输出交给后续线程或后端，以缩短对实时性的影响，后端可以是 UART、RTT 等。SEGGER RTT 在目标 RAM 中放置环形缓冲区，由调试探针在 CPU 运行时通过后台内存访问读取，无需额外引脚；非阻塞模式下缓冲区满时丢弃数据，阻塞模式则可能暂停应用。FreeRTOS 的追踪钩子文档也提醒，慢速的日志输出会破坏实时性。",
              "en": "Logging records discrete events and state. Zephyr's logging API defaults to deferred processing: the call site quickly enqueues a message and formatting and output go to a later thread or backend, shortening the impact on real-time behaviour; backends include UART and RTT. SEGGER RTT places ring buffers in target RAM, which the probe reads through background memory access while the CPU runs, with no extra pin; non-blocking modes drop data when buffers fill, while blocking mode may pause the application. FreeRTOS's trace-hook documentation also warns that slow logging output can break real-time behaviour."
            },
            "cites": [
              "sw-zephyr-logging",
              "sw-segger-rtt",
              "sw-freertos-trace"
            ]
          }
        ]
      },
      {
        "id": "tracing",
        "title": {
          "zh": "追踪：运行中看系统",
          "en": "Tracing: seeing the system while it runs"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "追踪在事件发生时记录时间线。Arm CoreSight 中的 ETM 为处理器生成指令执行追踪，数据可存入片上缓冲区，或经专用追踪总线送到片外由主机工具还原执行路径；ITM 与 DWT 通过 SWO 提供较低带宽的软件事件与数据观察。Zephyr 提供可配置的追踪钩子和 CTF、SystemView 等格式，并支持把追踪数据留在 RAM，崩溃后用调试器取回做事故后分析。与断点相比，追踪更适合观察难以复现、与时序相关的问题。",
              "en": "Tracing records a timeline as events happen. In Arm CoreSight, an ETM generates instruction trace for a processor; the data can be captured in an on-chip buffer or sent over a dedicated trace bus for host tools to reconstruct execution. ITM and DWT provide lower-bandwidth software events and data observation through SWO. Zephyr offers configurable tracing hooks and formats such as CTF and SystemView, and can keep trace data in RAM for post-mortem retrieval with a debugger after a crash. Compared with breakpoints, tracing is better suited to hard-to-reproduce, timing-related problems."
            },
            "cites": [
              "sw-arm-coresight",
              "sw-segger-interface",
              "sw-zephyr-tracing"
            ]
          }
        ]
      },
      {
        "id": "crash-localisation-workflow",
        "title": {
          "zh": "崩溃定位流程",
          "en": "A crash-localisation workflow"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "保留现场：让 panic 处理打印故障原因、寄存器和回溯，或配置为停机、进入 GDB Stub、导出 Core Dump 供事后分析。",
                  "en": "Preserve the scene: let the panic handler print the fault cause, registers and backtrace, or configure it to halt, enter a GDB stub or dump a core for post-mortem analysis."
                },
                "cites": [
                  "sw-esp-fatal"
                ]
              },
              {
                "text": {
                  "zh": "符号化：用与烧录镜像一致的 ELF 把 PC 地址解码为函数、文件和行号。",
                  "en": "Symbolise: decode PC addresses to function, file and line with the exact ELF that matches the flashed image."
                },
                "cites": [
                  "sw-esp-fatal"
                ]
              },
              {
                "text": {
                  "zh": "结合日志与追踪：检查最后的日志、任务切换、中断与队列事件的时间线，区分内存破坏、栈溢出、看门狗复位或驱动与外设问题。",
                  "en": "Combine logs and trace: examine the final log messages and the timeline of task switches, interrupts and queue events to separate memory corruption, stack overflow, watchdog reset or driver and peripheral problems."
                },
                "cites": [
                  "sw-zephyr-tracing",
                  "sw-freertos-trace",
                  "sw-esp-fatal"
                ]
              },
              {
                "text": {
                  "zh": "复现与验证：控制日志与追踪的开销，构造压力测试，并确认修复后最坏情况下的时序仍满足要求。",
                  "en": "Reproduce and verify: control logging and tracing overhead, build stress tests, and confirm that worst-case timing still meets requirements after the fix."
                },
                "cites": [
                  "sw-zephyr-logging",
                  "sw-freertos-trace"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "SWD 的两线接口与 JTAG、SWO 的引脚关系取自 Arm ADI 规范页与 SEGGER 官方接口说明；CoreSight ETM 追踪来自 Arm 官方指南，该页面抓取时只返回标题，相关表述由搜索摘要核对。",
          "en": "SWD's two-wire interface and its pin relation to JTAG and SWO come from the Arm ADI specification page and SEGGER's official interface description; CoreSight ETM tracing comes from Arm's official guide, whose fetch returned only the title, so the description was checked via search excerpts."
        },
        "cites": [
          "sw-arm-adi",
          "sw-segger-interface",
          "sw-arm-coresight"
        ]
      },
      {
        "text": {
          "zh": "日志与追踪机制来自 Zephyr、SEGGER RTT 与 FreeRTOS 官方文档；FreeRTOS trace 页面直接抓取无正文，相关提醒由官方页面搜索摘要确认。",
          "en": "Logging and tracing mechanisms come from official Zephyr, SEGGER RTT and FreeRTOS documentation; the FreeRTOS trace page returned no body text directly, so its warnings were confirmed via official-page search excerpts."
        },
        "cites": [
          "sw-zephyr-logging",
          "sw-segger-rtt",
          "sw-freertos-trace",
          "sw-zephyr-tracing"
        ]
      },
      {
        "text": {
          "zh": "崩溃定位流程是工程实践归纳；ESP-IDF 的寄存器与回溯示例基于 ESP32-S3（Xtensa），与 Arm Cortex-M 的异常和回溯机制不同，未对特定硬件做实测。",
          "en": "The crash-localisation workflow is an engineering synthesis; ESP-IDF register and backtrace examples are based on ESP32-S3 (Xtensa), which differs from Arm Cortex-M exception and backtrace mechanisms, and no specific hardware was tested here."
        },
        "cites": [
          "sw-esp-fatal"
        ]
      }
    ],
    "sources": [
      "sw-arm-adi",
      "sw-segger-interface",
      "sw-zephyr-logging",
      "sw-segger-rtt",
      "sw-freertos-trace",
      "sw-arm-coresight",
      "sw-zephyr-tracing",
      "sw-esp-fatal"
    ]
  },
  "practice/dev-lifecycle": {
    "id": "dev-lifecycle",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "从需求到维护，嵌入式开发是一条可追溯的工程链：系统、硬件、固件、测试与质量角色分工协作，V 模型给出“左侧分解、右侧验证”的参考框架。",
      "en": "From requirements to maintenance, embedded development is a traceable engineering chain. System, hardware, firmware, test and quality roles collaborate, and the V-model offers a reference of 'decompose on the left, verify on the right'."
    },
    "sections": [
      {
        "id": "lifecycle-chain",
        "title": {
          "zh": "一条贯穿产品生命的流程链",
          "en": "A process chain across the product life"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "嵌入式产品很少是写完代码就结束的项目。ISO/IEC/IEEE 12207 把软件生命周期定义为可裁剪的过程集合，覆盖从概念、开发到运行、维护和退役；日本 IPA 的嵌入式开发流程指南则把系统需求、系统架构、软件需求、软件设计、实现、集成测试和系统测试列为前后衔接的活动。不同行业会按安全等级裁剪这些活动，但“先明确需求，再设计和验证”的主线不变。",
              "en": "Embedded products are rarely finished when the code is written. ISO/IEC/IEEE 12207 defines the software life cycle as a tailorable set of processes spanning concept, development, operation, maintenance and retirement. Japan's IPA guide for embedded software lays out system requirements, system architecture, software requirements, software design, implementation, integration testing and system testing as linked activities. Industries tailor these activities to their safety needs, but the main line — clarify requirements first, then design and verify — stays the same."
            },
            "cites": [
              "pr-iso-12207",
              "pr-ipa-guide"
            ]
          }
        ]
      },
      {
        "id": "v-model",
        "title": {
          "zh": "V 模型：左边分解，右边验证",
          "en": "V-model: decompose left, verify right"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "常见的 V 模型把需求定义、架构与设计放在左侧，实现位于底部，右侧是验证与确认（V&V）。左侧每下降一层，就要为它准备对应的验证：需求要能验收，架构要能做集成测试，设计要能做单元测试。V 模型是参考，不是教条；SEI 也提醒团队可以用迭代方式实施，但需求、架构和实现的变更需要可追溯，否则“V 的底部”会变成返工黑洞。",
              "en": "In the familiar V-model, requirements definition, architecture and design sit on the left branch, implementation at the bottom and verification and validation (V&V) on the right. Each step down the left needs a matching check: requirements must be acceptable, architecture must be integration-testable, design must be unit-testable. The V is a reference, not dogma; SEI notes teams can work iteratively, but changes to requirements, architecture and implementation must stay traceable or the bottom of the V becomes a rework trap."
            },
            "cites": [
              "pr-sei-vmodel",
              "pr-ipa-guide"
            ]
          }
        ]
      },
      {
        "id": "roles",
        "title": {
          "zh": "角色怎么分工",
          "en": "How roles divide the work"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "系统/产品工程师：把用户需求转成可测试的系统需求，完成软硬件划分与接口定义。",
                  "en": "System/product engineer: turns user needs into testable system requirements and defines the hardware–software split and interfaces."
                },
                "cites": [
                  "pr-ipa-guide"
                ]
              },
              {
                "text": {
                  "zh": "硬件工程师：负责原理图、PCB、电源/时钟/复位与 EMC，并产出最小系统与测试点；ST 的硬件开发指南是这类工作的典型输入。",
                  "en": "Hardware engineer: owns schematic, PCB, power/clock/reset and EMC, and produces the minimal system and test points; ST's hardware development guide is a typical input to this work."
                },
                "cites": [
                  "pr-st-an4488"
                ]
              },
              {
                "text": {
                  "zh": "固件工程师：实现驱动、RTOS 任务、通信协议与诊断，完成单元测试和软硬件联调。",
                  "en": "Firmware engineer: implements drivers, RTOS tasks, communication protocols and diagnostics, and performs unit tests and hardware–software integration."
                },
                "cites": [
                  "pr-ipa-guide"
                ]
              },
              {
                "text": {
                  "zh": "测试/验证工程师：依据需求编写测试用例，执行单元、集成、系统和验收测试，并独立报告结果。",
                  "en": "Test/verification engineer: writes test cases from requirements, runs unit, integration, system and acceptance tests, and reports results independently."
                },
                "cites": [
                  "pr-sei-vmodel",
                  "pr-ipa-guide"
                ]
              },
              {
                "text": {
                  "zh": "质量与配置管理：维护需求—设计—代码—测试—发布之间的追踪关系，管理基线、变更与缺陷。",
                  "en": "Quality and configuration management: maintain traceability from requirements to design, code, tests and releases, and control baselines, changes and defects."
                },
                "cites": [
                  "pr-iso-12207"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "traceability",
        "title": {
          "zh": "把“做完”变成“可证明”",
          "en": "Make 'done' provable"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "流程的产出不是文档本身，而是证据：每条需求都能追到设计、代码、测试和发布版本，每个已知问题都有处置结论。维护阶段的缺陷和现场数据要回流到需求与测试用例，形成闭环。团队规模不同，一个人可以兼任多个角色，但职责和验收标准仍应写清楚，避免“硬件等固件、固件等硬件”的接口真空。",
              "en": "The output of the process is not paperwork but evidence: every requirement traces to design, code, tests and the released version, and every known issue has a disposition. Field defects and maintenance data should flow back into requirements and test cases to close the loop. Team sizes vary and one person may wear several hats, but responsibilities and acceptance criteria should still be explicit so that 'hardware waiting for firmware, firmware waiting for hardware' does not leave an interface gap."
            },
            "cites": [
              "pr-iso-12207",
              "pr-ipa-guide"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "岗位名称与阶段划分因公司而异；所引标准与指南规定的是活动和工作产品，而非唯一团队编制。",
          "en": "Job titles and phase boundaries vary by company; the cited standards and guides define activities and work products, not one mandated team structure."
        },
        "cites": [
          "pr-iso-12207",
          "pr-ipa-guide"
        ]
      },
      {
        "text": {
          "zh": "V 模型的描述取自 SEI 文章与 IPA 指南，是一种常见参考模型；迭代或敏捷开发同样可以使用，但需保留可追溯性。",
          "en": "The V-model description draws on an SEI article and the IPA guide as a common reference; iterative or agile development is also compatible, provided traceability is preserved."
        },
        "cites": [
          "pr-sei-vmodel",
          "pr-ipa-guide"
        ]
      },
      {
        "text": {
          "zh": "硬件侧的具体设计规则仅引用 ST 指南作为示例，并非所有 MCU 通用。",
          "en": "Hardware design details cite ST's guide only as an example and are not universal across all MCUs."
        },
        "cites": [
          "pr-st-an4488"
        ]
      }
    ],
    "sources": [
      "pr-ipa-guide",
      "pr-iso-12207",
      "pr-sei-vmodel",
      "pr-st-an4488"
    ]
  },
  "practice/read-docs": {
    "id": "read-docs",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "数据手册、参考手册、应用笔记和勘误表各有分工。先确认文档版本与适用硅片，再按硬件边界、寄存器编程、已知限制三条线检索，能少走很多弯路。",
      "en": "Datasheets, reference manuals, application notes and errata each have a role. Confirm document revision and applicable silicon first, then read along three lines — hardware limits, register programming and known restrictions — to avoid many dead ends."
    },
    "sections": [
      {
        "id": "doc-family",
        "title": {
          "zh": "同一个芯片，不止一本手册",
          "en": "More than one manual per chip"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "数据手册（datasheet）面向器件本身：引脚、封装、电气特性、工作条件和订货信息。技术参考手册/参考手册（TRM/RM）面向编程：外设的功能、寄存器、时序与编程模型。TI 明确说 TRM 不是数据手册的替代品，而是配套指南；数据手册保留高层特性，TRM 展开寄存器与编程细节。应用笔记补充典型电路、算法或调试经验，勘误表（errata）则列出硅片与文档的偏差及规避建议。",
              "en": "A datasheet describes the device itself: pins, package, electrical characteristics, operating conditions and ordering information. A technical/reference manual (TRM/RM) describes programming: peripheral functions, registers, timing and programming models. TI states the TRM is not a replacement for the datasheet but a companion: the datasheet keeps high-level features, the TRM expands register and programming details. Application notes add circuits, algorithms or debug experience, while an errata sheet lists deviations in silicon or documentation and suggested workarounds."
            },
            "cites": [
              "pr-ti-trm-preface",
              "pr-microchip-avr-datasheet",
              "pr-microchip-dspic33a-docs"
            ]
          }
        ]
      },
      {
        "id": "revision-fit",
        "title": {
          "zh": "先核对版本和适用对象",
          "en": "Check revision and applicability first"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "读之前先确认四件事：文档编号、版本号、覆盖的具体型号/系列、对应的硅片修订版。ST 的 ES0340 明确给出了适用器件以及内核、系统、文档勘误的汇总；Microchip 的器件勘误同样按硅片 Device/Revision ID 列出异常。设计定型前若错配版本，原理图和固件都可能出现“按手册没错、上板却不对”的情况。",
              "en": "Before reading, confirm four things: document number, revision, the exact part or family covered and the matching silicon revision. ST's ES0340 names its applicable devices and summarizes core, system and documentation errata; Microchip device errata likewise list anomalies by silicon Device/Revision ID. If revisions are mismatched before design freeze, schematics and firmware can both fail in the field despite following the manual."
            },
            "cites": [
              "pr-st-es0340",
              "pr-microchip-avr-datasheet",
              "pr-microchip-pic18-errata"
            ]
          }
        ]
      },
      {
        "id": "question-driven",
        "title": {
          "zh": "按问题查，而不是从第一页读",
          "en": "Read by question, not from page one"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "硬件边界：先查数据手册的绝对最大额定值、推荐工作条件、电气特性和引脚定义，再看应用笔记中的外围电路。",
                  "en": "Hardware limits: check absolute maximum ratings, recommended operating conditions, electrical characteristics and pin definitions in the datasheet, then consult application notes for peripheral circuits."
                },
                "cites": [
                  "pr-microchip-avr-datasheet",
                  "pr-st-an4488"
                ]
              },
              {
                "text": {
                  "zh": "驱动实现：查参考手册的功能描述、寄存器位定义、时序图和初始化流程；TI 产品页会把数据手册、TRM 与勘误分开列出。",
                  "en": "Driver implementation: use the reference manual's functional description, register bit definitions, timing diagrams and initialization flow; TI product pages list datasheets, TRMs and errata separately."
                },
                "cites": [
                  "pr-ti-trm-preface",
                  "pr-ti-mspm0g3507"
                ]
              },
              {
                "text": {
                  "zh": "异常与限制：先检索勘误，再看文档修订历史；确认问题是否已修复、是否有软件规避或硬件改版要求。",
                  "en": "Anomalies and limits: search the errata first, then the document revision history, to see whether an issue is fixed and whether a software workaround or board change is required."
                },
                "cites": [
                  "pr-st-es0340",
                  "pr-microchip-dspic33a-docs"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "reading-record",
        "title": {
          "zh": "留下可复核的阅读记录",
          "en": "Keep a reviewable reading record"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "把结论记成“文档编号+版本+章节/表号+适用硅片”，比只抄一个寄存器值可靠得多。勘误里给出的规避办法往往有前提条件，必须回到数据手册和参考手册核对，并在目标板上复测。Microchip 也强调数据手册是首要设计文档，勘误给出的固件建议不能替代对规格本身的确认。",
              "en": "Record conclusions as 'document number + revision + section/table + applicable silicon', which is far more reliable than copying a register value alone. Errata workarounds usually carry preconditions; verify them against the datasheet and reference manual and retest on the target board. Microchip likewise treats the datasheet as the primary design document, and errata firmware recommendations do not replace confirming the specification itself."
            },
            "cites": [
              "pr-microchip-dspic33a-docs",
              "pr-ti-trm-preface"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "不同厂商命名不一致（TRM、RM、数据手册、勘误表、文档勘误），本条目以 ST、TI、Microchip 的文档为例，不覆盖全部供应商。",
          "en": "Vendors use different names (TRM, RM, datasheet, errata, documentation errata); this entry uses ST, TI and Microchip documents as examples and does not cover every supplier."
        },
        "cites": [
          "pr-ti-trm-preface",
          "pr-microchip-avr-datasheet"
        ]
      },
      {
        "text": {
          "zh": "“勘误按硅片修订版适用”和“规避需复测”来自示例文档；具体器件须以官网最新文档为准。",
          "en": "Silicon-revision applicability and the need to retest workarounds come from the example documents; for a specific part, always check the vendor's latest documents."
        },
        "cites": [
          "pr-st-es0340",
          "pr-microchip-pic18-errata"
        ]
      }
    ],
    "sources": [
      "pr-ti-trm-preface",
      "pr-microchip-avr-datasheet",
      "pr-microchip-dspic33a-docs",
      "pr-st-es0340",
      "pr-st-an4488",
      "pr-ti-mspm0g3507",
      "pr-microchip-pic18-errata"
    ]
  },
  "practice/bringup-checklist": {
    "id": "bringup-checklist",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "新板第一次上电，目标不是“跑完所有功能”，而是用最小系统证明电源、时钟、复位、启动和调试链路可控，再逐层点亮外设。",
      "en": "On a new board's first power-up, the goal is not to run every feature but to prove with a minimal system that power, clock, reset, boot and debug are under control, then bring up peripherals layer by layer."
    },
    "sections": [
      {
        "id": "before-power",
        "title": {
          "zh": "上电前：照清单核对硬件",
          "en": "Before power-up: check hardware against a list"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "供电：核对每路电源的电压、电流能力、去耦电容位置与上电/掉电时序，确认没有电源对地短路。",
                  "en": "Power: verify each rail's voltage, current capability, decoupling placement and power-up/down sequencing, and confirm no rail is shorted to ground."
                },
                "cites": [
                  "pr-st-an4488",
                  "pr-ti-slaae76"
                ]
              },
              {
                "text": {
                  "zh": "复位与启动：确认 NRST/复位引脚的上下拉和滤波、BOOT/启动模式引脚电平、调试端口未被复用占用。",
                  "en": "Reset and boot: confirm pull-up/down and filtering on the reset pin, correct BOOT/boot-mode pin levels, and that debug pins are not blocked by multiplexing."
                },
                "cites": [
                  "pr-st-an4488",
                  "pr-ti-slaae76"
                ]
              },
              {
                "text": {
                  "zh": "时钟与调试：核对晶振/负载电容或外部时钟源，确认 SWD/JTAG 接线与供电参考。",
                  "en": "Clock and debug: verify crystal/load capacitors or external clock source, and confirm SWD/JTAG wiring and the voltage reference."
                },
                "cites": [
                  "pr-st-an4488",
                  "pr-ti-slaae76"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "first-power",
        "title": {
          "zh": "首次上电：先测电，再联机",
          "en": "First power-up: measure power, then connect"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "先用限流电源和小电流限值上电，逐路测量电压、静态电流和关键点波形，确认没有异常发热或短路。随后释放复位，确认启动引脚状态，连接调试器读取器件 ID。ST 的 AN4488 把电源、封装、时钟、复位、启动模式和调试列为最小硬件系统要点；TI 的 MSPM0 G 硬件开发指南也给出了电源、复位、时钟、调试和 Bootloader 的设计检查清单，二者都强调去耦电容要尽量靠近引脚。",
              "en": "First power on from a current-limited supply, measure each rail, quiescent current and key waveforms, and check for overheating or shorts. Then release reset, confirm boot pin states and attach the debugger to read the device ID. ST's AN4488 lists power, package, clocks, reset, boot mode and debug as minimum hardware system essentials; TI's MSPM0 G hardware development guide provides a design checklist covering power, reset, clocks, debug and bootloader, and both stress placing decoupling capacitors close to pins."
            },
            "cites": [
              "pr-st-an4488",
              "pr-ti-slaae76"
            ]
          }
        ]
      },
      {
        "id": "layer-by-layer",
        "title": {
          "zh": "逐层点亮：从能启动到能通信",
          "en": "Bring up layer by layer: from boot to communication"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "第一阶段只验证启动：时钟初始化、GPIO 点灯、串口输出版本号和复位原因。",
                  "en": "Stage 1 verifies boot only: clock initialization, a GPIO blink, serial output of version and reset cause."
                },
                "cites": [
                  "pr-st-an4488",
                  "pr-ti-slaae76"
                ]
              },
              {
                "text": {
                  "zh": "第二阶段验证内核与调试：中断、定时器、看门狗、调试器断点和复位行为。",
                  "en": "Stage 2 verifies core and debug: interrupts, timers, watchdog, debugger breakpoints and reset behavior."
                },
                "cites": [
                  "pr-ti-slaae76",
                  "pr-st-es0340"
                ]
              },
              {
                "text": {
                  "zh": "第三阶段逐个启用外设：GPIO、定时器/PWM、ADC、总线（I²C/SPI/UART）逐一做回环或自检，每加一个就留可复现的测试。",
                  "en": "Stage 3 enables peripherals one at a time — GPIO, timer/PWM, ADC, then buses such as I²C/SPI/UART — with a loopback or self-test for each and a reproducible test after every addition."
                },
                "cites": [
                  "pr-st-an4488",
                  "pr-ti-slaae76"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "record-failure",
        "title": {
          "zh": "记录与排故顺序",
          "en": "Record keeping and fault isolation order"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "记录单板编号、硅片修订版、供电电压与电流、时钟频率和固件版本。联机失败时按“供电→复位→启动引脚→时钟→调试接口→固件配置”的顺序排查，而不是随机改代码。动手前先翻该型号的勘误表，确认没有已知的启动、时钟或调试限制；涉及寄存器配置时，回到对应手册章节核对，避免把一次性“能跑”当成可复现的通过标准。",
              "en": "Record the board ID, silicon revision, supply voltage and current, clock frequency and firmware version. If the debugger cannot attach, isolate in the order power → reset → boot pins → clock → debug interface → firmware configuration instead of changing code at random. Before starting, check that part's errata for known boot, clock or debug restrictions, and verify register settings against the relevant manual section so a one-off 'it ran' is not mistaken for a reproducible pass."
            },
            "cites": [
              "pr-st-es0340",
              "pr-ti-trm-preface"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "清单综合 ST（STM32F4）与 TI（MSPM0 G）官方硬件设计应用笔记，仅覆盖典型 MCU 最小系统；复位上下拉、滤波电容、上电时序的取值必须查具体器件数据手册和参考设计。",
          "en": "The checklist synthesizes official ST (STM32F4) and TI (MSPM0 G) hardware design notes and covers only a typical MCU minimal system; reset pull-up/down, filter capacitor and supply sequencing values must come from the specific device datasheet and reference design."
        },
        "cites": [
          "pr-st-an4488",
          "pr-ti-slaae76"
        ]
      },
      {
        "text": {
          "zh": "“先查勘误”是通用工程建议，示例中的 ES0340 针对 STM32F101/F103 高密度器件，不代表所有芯片都存在同样问题。",
          "en": "Checking errata first is general engineering advice; ES0340 concerns STM32F101/F103 high-density devices and does not imply every chip has the same issues."
        },
        "cites": [
          "pr-st-es0340"
        ]
      }
    ],
    "sources": [
      "pr-st-an4488",
      "pr-ti-slaae76",
      "pr-st-es0340",
      "pr-ti-trm-preface"
    ]
  },
  "practice/low-power-reliability": {
    "id": "low-power-reliability",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "低功耗靠的是降低平均电流：让工作占空比更小、让休眠更深；可靠性则靠看门狗、时钟/电源监控和可观测的复位原因兜底。",
      "en": "Low power is about average current: shorter active duty and deeper sleep. Reliability comes from watchdogs, clock/power supervision and observable reset causes as a safety net."
    },
    "sections": [
      {
        "id": "energy-model",
        "title": {
          "zh": "先算平均电流，再谈低功耗",
          "en": "Average current before microamps"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "电池寿命由平均电流决定，而不是数据手册里最漂亮的休眠电流。平均电流取决于工作/休眠电流及各自的时间占比；先量清“工作—休眠”的时间结构，再决定优化哪一段。",
              "en": "Battery life depends on average current, not the lowest sleep-mode number in a datasheet. Average current depends on active and sleep currents and their time shares; measure the active/sleep time structure first, then decide what to optimize."
            },
            "cites": [
              "pr-st-an5652"
            ]
          }
        ]
      },
      {
        "id": "mode-tradeoff",
        "title": {
          "zh": "休眠越深，代价越大",
          "en": "Deeper sleep, higher cost"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "低功耗模式通常分级：浅睡只停 CPU，深睡关闭更多时钟、外设与电源域。模式越深，唤醒源通常越少、唤醒时间越长、需恢复的状态越多。ST 按“功耗、启动时间、可用唤醒源”折中；NXP 的 MCXA156 应用笔记给出 Deep Sleep 约 7.1 µs、Power Down 约 16.6 µs 的典型唤醒时间。选择休眠深度要结合系统响应时限，而不是只看电流表。",
              "en": "Low-power modes are tiered: shallow sleep stops the CPU, deeper sleep gates more clocks, peripherals and power domains. Deeper modes usually mean fewer wake sources, longer wake-up and more state to restore. ST frames the choice as a trade-off among consumption, start-up time and available wake sources; NXP's MCXA156 application note lists typical wake-up times of about 7.1 µs for Deep Sleep and 16.6 µs for Power Down. Pick sleep depth against the system's response deadline, not just the current meter."
            },
            "cites": [
              "pr-st-an2629",
              "pr-st-an5652",
              "pr-nxp-an14447"
            ]
          }
        ]
      },
      {
        "id": "wake-path",
        "title": {
          "zh": "让唤醒只在必要时发生",
          "en": "Wake only when necessary"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "关闭不用的外设时钟和电源域，未用引脚设为确定电平；调试器连接会使部分调试逻辑保持供电，实测电流偏大。",
                  "en": "Gate clocks and power to unused peripherals and drive unused pins to defined levels; a connected debugger keeps some debug logic powered and inflates measured current."
                },
                "cites": [
                  "pr-st-an5652",
                  "pr-st-an2629"
                ]
              },
              {
                "text": {
                  "zh": "用中断、RTC、DMA 等事件代替 CPU 轮询，减少唤醒次数和每次唤醒的工作量。",
                  "en": "Use interrupts, RTC alarms and DMA instead of CPU polling to reduce wake-up count and work per wake."
                },
                "cites": [
                  "pr-st-an2629",
                  "pr-microchip-lowpower"
                ]
              },
              {
                "text": {
                  "zh": "测量要在目标电压、温度和真实外设负载下进行；数据手册的休眠电流通常在特定条件下测得，不能直接当作产品保证值。",
                  "en": "Measure at the target voltage, temperature and real peripheral load; datasheet sleep currents are measured under specific conditions and are not product guarantees."
                },
                "cites": [
                  "pr-st-an5652",
                  "pr-nxp-an14447"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "watchdog",
        "title": {
          "zh": "看门狗：软件跑飞时的恢复网",
          "en": "Watchdog: recovery when software goes astray"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "看门狗在软件没有按时“喂狗”时触发复位或中断。TI 的应用简报把它描述为检测非法软件状态并触发受控复位的手段；ST 的独立看门狗（IWDG）由专用低速时钟驱动，即使主时钟失效仍能工作，并可在复位后自动使能。窗口看门狗则同时限制“太早”和“太晚”的喂狗。",
              "en": "A watchdog triggers a reset or interrupt when software fails to service it in time. TI's application brief describes it as detecting invalid software states and issuing a controlled reset; ST's independent watchdog (IWDG) runs from a dedicated low-speed clock, keeps working if the main clock fails and can be enabled automatically after reset. A window watchdog also rejects 'too early' and 'too late' servicing."
            },
            "cites": [
              "pr-ti-slaa987",
              "pr-st-iwdg",
              "pr-st-um3346",
              "pr-adi-watchdog"
            ]
          }
        ]
      },
      {
        "id": "reliability-practice",
        "title": {
          "zh": "看门狗不是万能药",
          "en": "A watchdog is not a silver bullet"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "喂狗应基于“所有关键任务都按时完成”的检查点，而不是放在定时器中断里无条件刷新；否则主循环卡死时狗仍会被喂。",
                  "en": "Service the watchdog from a checkpoint meaning 'all critical tasks completed on time', not unconditionally in a timer ISR; otherwise a stuck main loop still gets fed."
                },
                "cites": [
                  "pr-ti-slaa987",
                  "pr-adi-watchdog"
                ]
              },
              {
                "text": {
                  "zh": "超时时间要覆盖正常最坏情况的余量，又要在故障恢复时限内；最好配合掉电检测、时钟监控和 CRC 等多重措施，而不是只依赖一种机制。",
                  "en": "Set the timeout to cover worst-case normal work while still meeting the fault-recovery deadline; combine it with brown-out detection, clock monitoring and CRC rather than relying on one mechanism."
                },
                "cites": [
                  "pr-adi-watchdog",
                  "pr-st-um3346"
                ]
              },
              {
                "text": {
                  "zh": "现场记录复位原因寄存器，区分上电、看门狗、软件和引脚复位；在实验室故意停止喂狗或制造时钟故障，确认能按预期恢复并留下日志。",
                  "en": "Record reset-cause registers in the field to distinguish power-on, watchdog, software and pin resets; in the lab deliberately stop servicing the watchdog or inject a clock fault and confirm recovery and logging behave as intended."
                },
                "cites": [
                  "pr-ti-slau369",
                  "pr-st-um3346"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "休眠电流、唤醒时间等数值随器件、电压、温度和代码位置变化；文中 NXP 的 7.1 µs/16.6 µs 是 MCXA156 应用笔记列出的典型值，不可跨型号套用。",
          "en": "Sleep currents and wake-up times vary with device, voltage, temperature and code location; the NXP 7.1 µs/16.6 µs figures are typical values tabulated for MCXA156 and must not be applied across part numbers."
        },
        "cites": [
          "pr-nxp-an14447"
        ]
      },
      {
        "text": {
          "zh": "看门狗相关建议综合 TI、ST 的器件文档以及 ADI 关于 IEC 61508 的技术文章；后者是工业功能安全的二手资料，不代表本条目对任何具体认证等级的声明。",
          "en": "Watchdog guidance synthesizes TI and ST device documentation with ADI material discussing IEC 61508; the latter is a secondary technical article on industrial functional safety and makes no claim about any specific certification level here."
        },
        "cites": [
          "pr-adi-watchdog",
          "pr-ti-slaa987"
        ]
      },
      {
        "text": {
          "zh": "“喂狗放在检查点而非中断”是通用工程实践，ADI 文章亦讨论时间与逻辑监控；不同安全标准对诊断覆盖率另有要求。",
          "en": "Servicing the watchdog from checkpoints rather than an ISR is common engineering practice, and ADI discusses temporal and logical monitoring; specific safety standards impose their own diagnostic-coverage requirements."
        },
        "cites": [
          "pr-adi-watchdog"
        ]
      }
    ],
    "sources": [
      "pr-st-an5652",
      "pr-st-an2629",
      "pr-nxp-an14447",
      "pr-microchip-lowpower",
      "pr-ti-slaa987",
      "pr-st-iwdg",
      "pr-st-um3346",
      "pr-ti-slau369",
      "pr-adi-watchdog"
    ]
  },
  "practice/ota-versioning": {
    "id": "ota-versioning",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "固件升级要同时回答三个问题：这是什么版本、坏了能不能退回去、怎样安全地把新镜像装上。版本语义、A/B 槽与签名验证是三条主线。",
      "en": "Firmware updates must answer three questions: which version is this, can a bad update be rolled back, and how is the new image installed safely. Version semantics, A/B slots and signature verification are the three main threads."
    },
    "sections": [
      {
        "id": "semver",
        "title": {
          "zh": "版本号是一种契约",
          "en": "A version number is a contract"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "语义化版本（SemVer）用“主版本.次版本.修订号”表达兼容性：不兼容的改动升主版本，向后兼容的新功能升次版本，向后兼容的修复升修订号。规范还要求：已发布版本的内容不得修改，任何修改都要发新版本；预发布版本（如 -rc.1）优先级低于对应的正式版本。对固件而言，版本号还应与硬件修订、配置和构建标识一起记录，否则同一个版本号可能对应不同板子的镜像。",
              "en": "Semantic Versioning (SemVer) uses MAJOR.MINOR.PATCH to express compatibility: incompatible changes bump MAJOR, backward-compatible features MINOR, backward-compatible fixes PATCH. The spec also says a released version's contents must not be modified — any change needs a new version — and pre-release versions such as -rc.1 have lower precedence than the corresponding normal version. For firmware, record the version alongside hardware revision, configuration and build identity; otherwise one version number can map to images for different boards."
            },
            "cites": [
              "pr-semver"
            ]
          }
        ]
      },
      {
        "id": "ab-slots",
        "title": {
          "zh": "A/B 槽：把升级做成可回滚的交换",
          "en": "A/B slots: a rollback-capable swap"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "以 MCUboot 为代表的开源引导程序把 flash 分为 primary（运行）与 secondary（暂存）两个槽。新镜像先写入 secondary，引导程序校验通过后，在下一次启动时交换或测试启动；如果新镜像没能在规定时间内“自证正常”（标记 OK），下一次复位就会回退到旧镜像。Zephyr 的镜像管理接口同样围绕 primary/secondary 槽、pending 与 confirmed 状态工作，这说明“可回滚”是 OTA 设计的一等公民。",
              "en": "Open-source bootloaders such as MCUboot divide flash into primary (running) and secondary (staging) slots. A new image is written to the secondary slot; after validation the bootloader swaps it in or test-boots it on the next reset. If the new image does not confirm itself by marking OK within the expected time, the next reset reverts to the old image. Zephyr's image management interface likewise works with primary/secondary slots and pending/confirmed states, making rollback a first-class OTA design concern."
            },
            "cites": [
              "pr-mcuboot-design",
              "pr-zephyr-smp-image"
            ]
          }
        ]
      },
      {
        "id": "release-pipeline",
        "title": {
          "zh": "一条可审计的发布链",
          "en": "An auditable release chain"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "构建可复现：由源码、工具链和配置生成镜像，记录版本、构建号、目标硬件与依赖关系。",
                  "en": "Reproducible build: produce the image from source, toolchain and configuration, recording version, build number, target hardware and dependencies."
                },
                "cites": [
                  "pr-semver",
                  "pr-mcuboot-design"
                ]
              },
              {
                "text": {
                  "zh": "发布前验证：在真实硬件上做启动自检、升级/回滚演练、断电恢复测试，并保留旧镜像以支持回退。",
                  "en": "Pre-release validation: run boot self-tests, upgrade/rollback drills and power-loss recovery tests on real hardware, and keep the previous image for fallback."
                },
                "cites": [
                  "pr-mcuboot-design",
                  "pr-zephyr-smp-image"
                ]
              },
              {
                "text": {
                  "zh": "灰度与观测：先小范围推送，监控启动成功率、回滚率和版本分布，再扩大范围。",
                  "en": "Staged rollout and observation: push to a small group first, watch boot success, rollback rate and version distribution, then expand."
                },
                "cites": [
                  "pr-zephyr-smp-image"
                ]
              },
              {
                "text": {
                  "zh": "流程与记录：ISO 24089 在组织与项目层面规定软件更新工程的要求与建议，涵盖更新包、车辆配置信息和流程证据，可作为汽车 OTA 的流程参考。",
                  "en": "Process and records: ISO 24089 specifies software update engineering requirements and recommendations at organizational and project level, covering update packages, vehicle configuration information and process evidence — a reference for automotive OTA."
                },
                "cites": [
                  "pr-iso-24089"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "secure-update",
        "title": {
          "zh": "安全更新：签名、防降级、防断电",
          "en": "Secure update: signature, anti-rollback, power-loss safety"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "引导程序在启动前校验镜像头、SHA-256 哈希，并用内置或硬件提供的公钥验证签名；校验失败的镜像不能运行。防降级可通过比较版本号或受保护的安全计数器实现，后者存放在受信任的非易失存储中，更适合防止攻击者回退到有漏洞的旧版本。升级过程中掉电也不能“变砖”：MCUboot 通过镜像尾部的状态记录恢复中断的交换，并支持检查多个镜像之间的依赖。",
              "en": "Before boot, the bootloader verifies the image header and SHA-256 hash and validates the signature against a built-in or hardware-provisioned public key; a failed image does not run. Downgrade prevention can compare version numbers or a protected security counter stored in trusted non-volatile memory, the latter being better suited to stopping attackers from reverting to a vulnerable release. Power loss mid-upgrade must not brick the device: MCUboot recovers interrupted swaps from trailer status records and can check dependencies between multiple images."
            },
            "cites": [
              "pr-mcuboot-design"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "SemVer 只规定软件版本号如何表达兼容性，不规定固件镜像格式、签名算法或回滚机制；MCUboot/Zephyr 只是开源实现示例，商业 bootloader 的能力和限制需查对应文档。",
          "en": "SemVer governs how version numbers express compatibility; it does not define firmware image format, signature algorithms or rollback. MCUboot/Zephyr are open-source implementation examples; check the relevant documentation for any commercial bootloader."
        },
        "cites": [
          "pr-semver",
          "pr-mcuboot-design",
          "pr-zephyr-smp-image"
        ]
      },
      {
        "text": {
          "zh": "ISO 24089 适用于道路车辆软件更新，并非通用 IoT 的强制标准；本条目仅将其作为组织与项目级流程的参考。",
          "en": "ISO 24089 applies to road-vehicle software updates and is not a mandatory standard for general IoT; it is used here only as a reference for organization- and project-level process."
        },
        "cites": [
          "pr-iso-24089"
        ]
      },
      {
        "text": {
          "zh": "防降级、镜像依赖和断电恢复等能力在 MCUboot 中需要特定配置和硬件支持（如受信任存储、密钥接口），不是默认自动具备。",
          "en": "Anti-rollback, image dependencies and power-loss recovery in MCUboot require specific configuration and hardware support such as trusted storage or key interfaces; they are not automatic by default."
        },
        "cites": [
          "pr-mcuboot-design"
        ]
      }
    ],
    "sources": [
      "pr-semver",
      "pr-mcuboot-design",
      "pr-zephyr-smp-image",
      "pr-iso-24089"
    ]
  },
  "automotive/ee-architecture": {
    "id": "ee-architecture",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "汽车电子电气架构正从“一个功能一个 ECU”的分布式形态，经按功能域集中的域控制器，走向按物理位置分区、由中央计算统一调度的中央计算加区域架构。",
      "en": "Automotive E/E architecture is evolving from distributed 'one ECU per function' designs, through domain controllers that consolidate by function, toward central computing with zone controllers organized by physical location."
    },
    "sections": [
      {
        "id": "distributed",
        "title": {
          "zh": "分布式：每个功能一个 ECU",
          "en": "Distributed: one ECU per function"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "早期车辆把每个功能做成独立 ECU：发动机、制动、门锁、车窗各有控制器，通过 CAN/LIN 等总线交换信号。这种结构简单、供应商边界清晰，但 ECU 数量随功能增长，线束变长，跨功能协作和整车级软件更新都更困难。TI 指出，今天的 E/E 架构主要仍是按动力总成等功能划分的域架构；软件定义汽车则把创新更多集中到软件与计算平台。",
              "en": "Early vehicles implemented each function as its own ECU: engine, braking, door locks and windows each had a controller exchanging signals over CAN/LIN buses. This is simple and draws clean supplier boundaries, but ECU count grows with features, harnesses lengthen, and cross-function coordination and whole-vehicle software updates get harder. TI notes that today's E/E architectures still mainly use domain architectures organized by function, such as powertrain, while software-defined vehicles shift innovation toward software and compute platforms."
            },
            "cites": [
              "auto-ti-spry345",
              "auto-renesas-ee"
            ]
          }
        ]
      },
      {
        "id": "domain",
        "title": {
          "zh": "域控制器：按功能集中",
          "en": "Domain controllers: consolidate by function"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "域架构把相近功能收拢到一个算力更强的控制器，例如动力域、底盘域、座舱域和自动驾驶域；域控制器协调下属 ECU 与传感器/执行器。Vector 的技术文章指出，域和中央服务器架构把高性能计算机引入车辆，使各 ECU 的耦合下降；瑞萨则把域架构概括为“按功能分配来优化”。代价是不同域之间仍需要跨域网关，且功能扩展常受域边界约束。",
              "en": "Domain architecture consolidates related functions into a more powerful controller — powertrain, chassis, cockpit and automated-driving domains — which coordinates subordinate ECUs and sensors/actuators. Vector's technical article notes that domain and central-server architectures bring high-performance computers into the vehicle and decouple individual ECUs; Renesas summarizes domain architecture as optimizing by function allocation. The cost is that cross-domain gateways are still needed, and feature growth can be constrained by domain boundaries."
            },
            "cites": [
              "auto-vector-adaptive-2019",
              "auto-renesas-ee"
            ]
          }
        ]
      },
      {
        "id": "zonal-central",
        "title": {
          "zh": "中央计算加区域：按位置分区",
          "en": "Central computing plus zones: organize by location"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "区域（zonal）架构按物理位置划分车辆，设若干区域控制器，由中央高性能计算单元承担跨域软件与算力密集任务。区域控制器负责本地电源分配、I/O 汇集和实时控制，经高速主干网（常见为以太网）连接中央计算。TI 明确对比：域架构按功能组织 ECU 和线束，区域架构按车辆内的地理位置归组功能。",
              "en": "Zonal architecture instead divides the vehicle by physical location into several zone controllers, with central high-performance compute units hosting cross-domain software and compute-heavy workloads. Zone controllers handle local power distribution, I/O aggregation and real-time control, linked to central compute over a high-speed backbone, commonly Ethernet. TI's white paper draws the contrast: domain architectures organize ECUs and cabling by function, while zone architectures group functions by geographical location inside the car."
            },
            "cites": [
              "auto-ti-spry345",
              "auto-infineon-sdv"
            ]
          }
        ]
      },
      {
        "id": "drivers-tradeoffs",
        "title": {
          "zh": "为什么转向区域架构",
          "en": "Why move to zones"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "软件定义汽车：功能由软件定义并可通过 OTA 演进，需要集中算力与可复用平台；英飞凌认为传统多 ECU 架构难以承受这种复杂度。",
                  "en": "Software-defined vehicles: features are defined in software and evolve via OTA, needing centralized compute and reusable platforms; Infineon argues traditional many-ECU architectures cannot handle this complexity."
                },
                "cites": [
                  "auto-infineon-sdv",
                  "auto-vector-adaptive-2019"
                ]
              },
              {
                "text": {
                  "zh": "线束与集成：就近连接传感器/执行器可缩短线束、降低重量与集成复杂度；区域控制器还把集中式保险丝盒改为靠近负载的智能开关。",
                  "en": "Harness and integration: connecting nearby sensors/actuators shortens wiring and reduces weight and integration complexity; zone controllers also replace centralized fuse boxes with smart switches closer to loads."
                },
                "cites": [
                  "auto-infineon-zcu",
                  "auto-ti-spry345"
                ]
              },
              {
                "text": {
                  "zh": "新挑战：区域架构把复杂度转移到软件、虚拟化与网络，需要在功能安全、信息安全、实时性与算力之间重新平衡；域架构与区域架构在过渡期会共存，选型取决于更新频率、带宽、安全等级与成本。",
                  "en": "New challenges: zoning shifts complexity into software, virtualization and networking, requiring a new balance among functional safety, cybersecurity, real-time behavior and compute; domain and zonal architectures will coexist during the transition, and the choice depends on update frequency, bandwidth, safety levels and cost."
                },
                "cites": [
                  "auto-renesas-ee",
                  "auto-vector-adaptive-2019"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "本条目描述的是架构演进的总体趋势，不是所有车型的现状；未引用市场占有率或出货量等易变数字。TI、Vector、瑞萨的表述角度不同，但对“域按功能、区域按位置”的对比一致。",
          "en": "This entry describes the overall direction of architecture evolution, not every vehicle program's current state, and cites no volatile market-share or shipment figures. TI, Vector and Renesas use different framings but agree on the contrast: domains by function, zones by location."
        },
        "cites": [
          "auto-ti-spry345",
          "auto-vector-adaptive-2019",
          "auto-renesas-ee"
        ]
      },
      {
        "text": {
          "zh": "英飞凌的 SDV 与区域控制器页面属于厂商技术宣传，对趋势的判断可能有立场；架构取舍仍需结合整车厂的平台规划。",
          "en": "Infineon's SDV and zone-controller pages are vendor technical marketing and may reflect a particular standpoint on the trend; architecture choices still depend on each automaker's platform plan."
        },
        "cites": [
          "auto-infineon-sdv",
          "auto-infineon-zcu"
        ]
      },
      {
        "text": {
          "zh": "Vector 的技术文章发表于 2019 年，描述的是当时的域/中央服务器架构观察；技术细节应以最新 AUTOSAR 与各家规范为准。",
          "en": "Vector's technical article dates from 2019 and reflects the domain/central-server view of that time; technical details should be checked against current AUTOSAR and vendor specifications."
        },
        "cites": [
          "auto-vector-adaptive-2019"
        ]
      }
    ],
    "sources": [
      "auto-ti-spry345",
      "auto-infineon-sdv",
      "auto-infineon-zcu",
      "auto-renesas-ee",
      "auto-vector-adaptive-2019"
    ]
  },
  "automotive/classic-architecture": {
    "id": "classic-architecture",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "AUTOSAR Classic Platform 用“应用—运行时环境（RTE）—基础软件（BSW）”三层把应用逻辑与单片机细节隔开。RTE 是通信中枢，BSW 再分为服务、ECU 抽象和微控制器抽象。",
      "en": "AUTOSAR Classic Platform separates application logic from microcontroller details with three layers — application, Runtime Environment (RTE) and Basic Software (BSW). RTE is the communication hub, while BSW is split into services, ECU abstraction and microcontroller abstraction."
    },
    "sections": [
      {
        "id": "three-layers",
        "title": {
          "zh": "三层：应用、RTE、基础软件",
          "en": "Three layers: application, RTE, basic software"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "AUTOSAR 在最高抽象层把运行在微控制器上的软件分为三层：应用层（Application）、运行时环境（RTE）和基础软件层（BSW）。应用层的软件组件（SW-C）不直接访问寄存器，而是通过 RTE 与其它组件或底层服务通信。AUTOSAR 官网描述 RTE：它让应用软件独立于具体 ECU 的映射，并管理应用与基础软件之间的数据交换。",
              "en": "At the highest abstraction level AUTOSAR splits software running on a microcontroller into three layers: the Application Layer, the Runtime Environment (RTE) and the Basic Software Layer (BSW). Application software components (SW-Cs) do not touch registers directly; they communicate with other components or lower-level services through the RTE. AUTOSAR's site describes the RTE as both a communication layer that makes the application software independent of ECU mapping and the control point for data exchange between application and basic software."
            },
            "cites": [
              "auto-autosar-cp-page",
              "auto-autosar-cp-layered"
            ]
          }
        ]
      },
      {
        "id": "bsw",
        "title": {
          "zh": "BSW 的分层与职责",
          "en": "Inside the basic software"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "服务层（Services）：操作系统、车辆网络通信与管理、存储/NVRAM 管理、诊断服务、ECU 状态管理。",
                  "en": "Services layer: operating system, vehicle network communication and management, memory/NVRAM management, diagnostic services and ECU state management."
                },
                "cites": [
                  "auto-autosar-cp-layered"
                ]
              },
              {
                "text": {
                  "zh": "ECU 抽象层（ECU Abstraction）：把外设和板载器件（含收发器、系统基础芯片、看门狗等）的访问标准化，向上提供位置无关的接口。",
                  "en": "ECU abstraction layer: standardizes access to on-board devices and peripherals, including transceivers, system basis chips and watchdogs, exposing location-independent interfaces upward."
                },
                "cites": [
                  "auto-autosar-cp-layered"
                ]
              },
              {
                "text": {
                  "zh": "微控制器抽象层（MCAL）：通过驱动访问 MCU 内部外设和外部器件，屏蔽具体芯片的差异。",
                  "en": "Microcontroller abstraction layer (MCAL): drivers access on-chip peripherals and external devices, hiding chip-specific differences."
                },
                "cites": [
                  "auto-autosar-cp-layered"
                ]
              },
              {
                "text": {
                  "zh": "复杂驱动（CDD）：在标准化分层之外，为特殊传感器/执行器提供直接访问 MCU 的通道，灵活但需自行保证安全与可移植性。",
                  "en": "Complex device drivers (CDDs): outside the standard layers, they give special sensors/actuators direct access to the MCU — flexible, but the project must handle safety and portability itself."
                },
                "cites": [
                  "auto-autosar-cp-layered"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "rte",
        "title": {
          "zh": "RTE：虚拟功能总线在 ECU 内的落点",
          "en": "RTE: the virtual function bus at ECU level"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "在开发阶段，软件组件通过“虚拟功能总线”（VFB）描述通信；集成到具体 ECU 后，RTE 为这些通信生成实现，从而让组件可以在不同 ECU 之间重新映射而少改代码。Vector 的文章指出，AUTOSAR Classic 通常用编译期配置、静态的 ECU 软件栈；与之相对，Adaptive 面向动态部署。MathWorks 也把 CP 描述为以 RTE 处理应用组件之间以及应用与 BSW 服务之间的通信。",
              "en": "During development, software components describe communication over a Virtual Functional Bus (VFB). Once mapped to a concrete ECU, the RTE generates the implementation, so components can be remapped across ECUs with few code changes. Vector's article notes that AUTOSAR Classic is typically a statically configured ECU stack built at compile time, whereas Adaptive targets dynamic deployment. MathWorks likewise describes CP as using the RTE for communication among application components and between applications and BSW services."
            },
            "cites": [
              "auto-vector-adaptive-2019",
              "auto-mathworks-platform-comparison",
              "auto-autosar-cp-layered",
              "auto-vector-ee-trends"
            ]
          }
        ]
      },
      {
        "id": "workflow-limits",
        "title": {
          "zh": "配置式开发与适用场景",
          "en": "Configuration-based development and fit"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "开发流程：功能/组件建模 → 系统映射到 ECU → 配置 BSW 与 OS → 生成 RTE 与代码 → 集成编译。大部分通信与调度在生成时确定。",
                  "en": "Workflow: model functions/components → map to ECUs → configure BSW and OS → generate RTE and code → integrate and build. Most communication and scheduling is fixed at generation time."
                },
                "cites": [
                  "auto-autosar-cp-layered",
                  "auto-mathworks-platform-comparison"
                ]
              },
              {
                "text": {
                  "zh": "适合硬实时、资源受限、功能相对确定的控制 ECU；Classic 的静态性带来可预测性和紧凑性，但不便于在运行时装载新服务。",
                  "en": "Suited to hard-real-time, resource-constrained control ECUs with relatively fixed functions; Classic's static design brings predictability and a small footprint but is less suited to loading new services at runtime."
                },
                "cites": [
                  "auto-mathworks-platform-comparison",
                  "auto-vector-adaptive-2019",
                  "auto-vector-ee-trends"
                ]
              },
              {
                "text": {
                  "zh": "Classic 并非“落后”：动力、底盘、车身等控制仍大量采用；Adaptive 更多用于需要高性能计算和灵活服务的高算力控制器，两者可以共存并通过网关协作。",
                  "en": "Classic is not obsolete: powertrain, chassis and body control still rely on it widely; Adaptive serves high-performance controllers needing flexible services, and the two coexist and cooperate through gateways."
                },
                "cites": [
                  "auto-vector-adaptive-2019",
                  "auto-mathworks-platform-comparison",
                  "auto-vector-ee-trends"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "分层描述依据 AUTOSAR 官方 R24-11 说明文档与官网；具体模块划分、接口和时序要求以各模块规范为准，本文只作架构概览。",
          "en": "The layering follows AUTOSAR's official R24-11 explanatory document and website; module boundaries, interfaces and timing details are governed by each module specification — this is only an architecture overview."
        },
        "cites": [
          "auto-autosar-cp-layered",
          "auto-autosar-cp-page"
        ]
      },
      {
        "text": {
          "zh": "Vector 与 MathWorks 的资料用于对照 Classic/Adaptive 与 BSW 分层的解释，属于厂商视角的二手说明，不构成对特定实现的性能承诺。",
          "en": "Vector and MathWorks materials are used as vendor explanations comparing Classic/Adaptive and BSW layers; they are secondary views, not performance commitments for a particular implementation."
        },
        "cites": [
          "auto-vector-adaptive-2019",
          "auto-mathworks-platform-comparison",
          "auto-vector-ee-trends"
        ]
      },
      {
        "text": {
          "zh": "文中没有引用具体版本的模块数量或性能指标，不同 AUTOSAR 发行版之间可能存在差异。",
          "en": "No module counts or performance figures for a specific release are cited; details can differ between AUTOSAR releases."
        },
        "cites": [
          "auto-autosar-cp-page"
        ]
      }
    ],
    "sources": [
      "auto-autosar-cp-layered",
      "auto-autosar-cp-page",
      "auto-mathworks-platform-comparison",
      "auto-vector-adaptive-2019",
      "auto-vector-ee-trends"
    ]
  },
  "automotive/adaptive-soa": {
    "id": "adaptive-soa",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "AUTOSAR Adaptive Platform 面向高性能 ECU，以 POSIX 操作系统、C++ 应用和面向服务架构（SOA）为基础，让应用能在运行时发现服务、动态建立通信。",
      "en": "AUTOSAR Adaptive Platform targets high-performance ECUs and builds on a POSIX operating system, C++ applications and a service-oriented architecture (SOA), letting applications discover services and establish communication at runtime."
    },
    "sections": [
      {
        "id": "why-adaptive",
        "title": {
          "zh": "为动态、算力密集的 ECU 而生",
          "en": "Born for dynamic, compute-heavy ECUs"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Classic 的静态配置难以满足自动驾驶、座舱等场景对高算力、频繁更新和灵活部署的需求。Adaptive Platform 面向这类高性能计算 ECU：应用以 C++ 编写，运行在 POSIX 操作系统之上，可动态加载和部署。MathWorks 把 Adaptive 描述为分布式计算与面向服务的架构，提供高性能计算、基于消息的通信和灵活的软件配置。",
              "en": "Classic's static configuration struggles with the high compute, frequent updates and flexible deployment that automated driving and cockpit systems demand. Adaptive Platform targets these high-performance ECUs: applications are written in C++, run on a POSIX operating system and can be deployed dynamically. MathWorks describes Adaptive as a distributed-computing, service-oriented architecture offering high-performance computing, message-based communication and flexible software configuration."
            },
            "cites": [
              "auto-mathworks-platform-comparison",
              "auto-autosar-ap-page",
              "auto-vector-ee-trends"
            ]
          }
        ]
      },
      {
        "id": "soa",
        "title": {
          "zh": "面向服务：事件、方法与字段",
          "en": "Service orientation: events, methods and fields"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "在 SOA 中，功能以服务的形式提供和消费。AUTOSAR 说明服务由事件（Events）、方法（Methods）和字段（Fields）组合而成；通信管理同时支持机器内（intra-machine）与跨机器（inter-machine）的服务通信。服务提供者可以在本 ECU 上，也可以在远端 ECU 上，应用代码相同，由通信基础设施处理位置差异。",
              "en": "In SOA, functionality is offered and consumed as services. AUTOSAR explains that a service combines events, methods and fields, and that communication management supports service communication both within a machine and across machines. A service may reside on the local ECU or on a remote ECU; application code stays the same while the communication infrastructure handles the location difference."
            },
            "cites": [
              "auto-autosar-ap-platformdesign",
              "auto-autosar-ap-swarch"
            ]
          }
        ]
      },
      {
        "id": "ara",
        "title": {
          "zh": "ARA：标准化运行时接口",
          "en": "ARA: standardized runtime interfaces"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "ara::com 是通信管理的核心接口，提供服务发现、服务代理与多种网络绑定；具体绑定（如 SOME/IP）由平台配置决定。",
                  "en": "ara::com is the main communication interface, providing service discovery, service proxies and multiple network bindings; the concrete binding (for example SOME/IP) is chosen by platform configuration."
                },
                "cites": [
                  "auto-autosar-ap-page",
                  "auto-vector-adaptive-veco2019"
                ]
              },
              {
                "text": {
                  "zh": "ara::com 是通信管理的核心接口，提供服务发现、服务代理与多种网络绑定；具体绑定（如 SOME/IP、DDS）由平台配置决定。",
                  "en": "ara::com is the main communication interface, providing service discovery, service proxies and multiple network bindings; the concrete binding (for example SOME/IP or DDS) is chosen by platform configuration."
                },
                "cites": [
                  "auto-autosar-ap-page",
                  "auto-vector-adaptive-2019",
                  "auto-vector-adaptive-veco2019"
                ]
              },
              {
                "text": {
                  "zh": "操作系统接口基于 POSIX（PSE51 子集），使应用可在不同的 POSIX 实现之间迁移。",
                  "en": "The OS interface is based on POSIX (the PSE51 subset), helping applications move between POSIX-based implementations."
                },
                "cites": [
                  "auto-vector-adaptive-2019"
                ]
              },
              {
                "text": {
                  "zh": "执行管理、状态管理、更新与配置管理等是平台的功能集群（Functional Cluster），由各自的规范定义。",
                  "en": "Execution management, state management, update and configuration management and others are platform functional clusters defined by their own specifications."
                },
                "cites": [
                  "auto-autosar-ap-page",
                  "auto-autosar-ap-swarch"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "classic-vs-adaptive",
        "title": {
          "zh": "与 Classic 的差别及边界",
          "en": "How it differs from Classic"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "Classic 以信号和静态配置为主，适合硬实时控制；Adaptive 以服务、动态发现和运行时配置为主，适合高算力、可更新的应用。二者并非替代关系：一个复杂的整车电子系统常同时包含两类 ECU，通过网关或 SOME/IP 等服务通信。Vector 也强调二者之间有很强的互操作性，Classic 可以为 Adaptive 提供失效可运行的支撑。",
              "en": "Classic is largely signal-based and statically configured, fitting hard-real-time control; Adaptive is service-based with dynamic discovery and runtime configuration, fitting compute-heavy, updatable applications. They are not replacements: a complex vehicle often contains both ECU types, linked through gateways or service communication such as SOME/IP. Vector also stresses strong interoperability, with Classic able to support Adaptive for fail-operational behavior."
            },
            "cites": [
              "auto-vector-adaptive-2019",
              "auto-mathworks-platform-comparison",
              "auto-vector-ee-trends"
            ]
          }
        ]
      },
      {
        "id": "limits",
        "title": {
          "zh": "别把“面向服务”当成“随便变”",
          "en": "Service orientation is not chaos"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "SOA 带来灵活性，但也增加了服务版本、接口兼容、发现与网络配置的复杂度。Adaptive 不保证应用自动安全：AUTOSAR 的 Adaptive 安全概述明确说明，使用该平台并不蕴含 ISO 26262-10 合规，平台只提供机制，系统仍需做风险分析、安全设计与验证。能否采用 Adaptive 还取决于芯片的算力、虚拟化和 POSIX 支持。",
              "en": "SOA adds flexibility but also complexity in service versions, interface compatibility, discovery and network configuration. Adaptive does not make an application safe by itself: AUTOSAR's Adaptive safety overview explicitly says that using the platform does not imply ISO 26262-10 compliance — the platform supplies mechanisms, while the system still needs risk analysis, safety design and verification. Feasibility also depends on chip compute, virtualization and POSIX support."
            },
            "cites": [
              "auto-autosar-safety-overview"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "Adaptive 平台仍在演进，文中引用的平台设计说明为 R21-11、软件架构说明为 R24-11，细节应以最新发行版为准；未引用未验证的市场数据。",
          "en": "The Adaptive Platform keeps evolving; the platform design explanation cited is R21-11 and the software architecture explanation R24-11, so details should be checked against the latest release. No unverified market figures are cited."
        },
        "cites": [
          "auto-autosar-ap-swarch",
          "auto-autosar-ap-platformdesign"
        ]
      },
      {
        "text": {
          "zh": "“POSIX PSE51 子集”来自 Vector 的资料，AUTOSAR 官网只强调基于 POSIX 配置文件；具体 API 以对应规范为准。",
          "en": "The 'POSIX PSE51 subset' wording comes from Vector material; AUTOSAR's website only stresses POSIX profiles. The exact APIs are defined by the relevant specification."
        },
        "cites": [
          "auto-vector-adaptive-2019",
          "auto-autosar-ap-page",
          "auto-vector-adaptive-veco2019"
        ]
      },
      {
        "text": {
          "zh": "ara::com 的具体绑定与 SOME/IP 等绑定的可用性取决于厂商实现和平台配置，本文没有给出性能或吞吐数字。",
          "en": "Concrete ara::com bindings and the availability of bindings such as SOME/IP depend on the vendor implementation and platform configuration; this entry gives no performance or throughput figures."
        },
        "cites": [
          "auto-autosar-ap-page",
          "auto-vector-adaptive-veco2019"
        ]
      }
    ],
    "sources": [
      "auto-autosar-ap-swarch",
      "auto-autosar-ap-page",
      "auto-autosar-ap-platformdesign",
      "auto-mathworks-platform-comparison",
      "auto-vector-adaptive-2019",
      "auto-autosar-safety-overview",
      "auto-vector-ee-trends",
      "auto-vector-adaptive-veco2019"
    ]
  },
  "automotive/automotive-os": {
    "id": "automotive-os",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "AUTOSAR OS 以 OSEK/VDX 为基线，为汽车 ECU 提供静态配置、固定优先级抢占调度、中断与时间保护；实时性来自可预测的任务时序。",
      "en": "AUTOSAR OS builds on OSEK/VDX, giving automotive ECUs statically configured, fixed-priority preemptive scheduling, interrupt handling and timing protection. Real-time behavior comes from predictable task timing."
    },
    "sections": [
      {
        "id": "osek-heritage",
        "title": {
          "zh": "从 OSEK/VDX 到 AUTOSAR OS",
          "en": "From OSEK/VDX to AUTOSAR OS"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "OSEK/VDX 在 20 世纪 90 年代提出统一的汽车 ECU 实时操作系统接口，旨在让应用软件跨实现、跨处理器可移植。其操作系统规范定义了任务管理、事件、资源、报警、错误处理等服务。AUTOSAR OS 以 OSEK OS 为基线，AUTOSAR 的操作系统规范列出 OSEK OS 的固定优先级调度、中断处理、OS 服务误用保护、StartOS/ShutdownOS 接口等特性。",
              "en": "OSEK/VDX defined a common real-time operating system interface for automotive ECUs in the 1990s so that application software could be ported across implementations and processors. Its OS specification covers task management, events, resources, alarms and error handling. AUTOSAR OS takes OSEK OS as its baseline: the AUTOSAR OS specification lists OSEK OS features such as fixed-priority scheduling, interrupt handling, protection against incorrect OS-service use and the StartOS/ShutdownOS interfaces, then extends them."
            },
            "cites": [
              "auto-osek-os21",
              "auto-autosar-cp-sws-os"
            ]
          }
        ]
      },
      {
        "id": "scheduling",
        "title": {
          "zh": "任务、优先级与可预测性",
          "en": "Tasks, priorities and predictability"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "任务按固定优先级抢占调度，高优先级就绪任务可打断低优先级任务；中断和任务有不同的优先级空间。",
                  "en": "Tasks are preemptively scheduled by fixed priority, so a higher-priority ready task can preempt a lower-priority one; interrupts and tasks occupy distinct priority spaces."
                },
                "cites": [
                  "auto-autosar-cp-sws-os",
                  "auto-osek-os21"
                ]
              },
              {
                "text": {
                  "zh": "共享资源可通过优先级天花板协议避免优先级反转：任务占用资源时，其优先级被提升到资源的天花板，防止被中优先级任务无限阻塞。",
                  "en": "Shared resources can use the priority ceiling protocol to avoid priority inversion: while a task holds a resource its priority is raised to the resource's ceiling, preventing indefinite blocking by medium-priority tasks."
                },
                "cites": [
                  "auto-autosar-cp-sws-os",
                  "auto-osek-os21"
                ]
              },
              {
                "text": {
                  "zh": "计数器（Counter）驱动报警（Alarm），可选择激活任务或设置事件；扩展任务用事件同步，基本任务适合周期性硬实时作业。",
                  "en": "Counters drive alarms, which can activate tasks or set events; extended tasks synchronize with events, while basic tasks suit periodic hard-real-time work."
                },
                "cites": [
                  "auto-osek-os21",
                  "auto-autosar-cp-sws-os"
                ]
              },
              {
                "text": {
                  "zh": "调度表（Schedule Table）按时间触发激活任务或设置事件；AUTOSAR OS 的可扩展等级 Class 1 即 OSEK OS 加调度表。",
                  "en": "Schedule tables activate tasks or set events on a time-triggered basis; AUTOSAR OS scalability Class 1 is OSEK OS plus schedule tables."
                },
                "cites": [
                  "auto-autosar-cp-rs-os",
                  "auto-autosar-cp-sws-os"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "scalability",
        "title": {
          "zh": "可扩展等级：按需要增加保护",
          "en": "Scalability classes: add protection as needed"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "AUTOSAR OS 用可扩展等级（Scalability Class）控制功能与成本：Class 1 是 OSEK OS 加调度表；Class 2 增加时间保护；Class 3 增加内存保护；Class 4 同时具备时间与内存保护。时间保护依赖高优先级定时器中断，内存保护需要 MPU/MMU 等硬件支持。Elektrobit 的资料指出 Class 3 还包括服务保护、可信函数与 OS-Application。",
              "en": "AUTOSAR OS uses scalability classes to tune capability and cost: Class 1 is OSEK OS plus schedule tables; Class 2 adds timing protection; Class 3 adds memory protection; Class 4 combines both. Timing protection needs a high-priority timer interrupt and memory protection needs hardware such as an MPU/MMU. Elektrobit's material adds that Class 3 covers service protection, trusted functions and OS-Applications."
            },
            "cites": [
              "auto-autosar-cp-rs-os",
              "auto-elektrobit-os",
              "auto-autosar-cp-sws-os",
              "auto-vector-task-scheduling"
            ]
          }
        ]
      },
      {
        "id": "timing-protection",
        "title": {
          "zh": "实时性不只是“跑得快”",
          "en": "Real-time is more than raw speed"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "实时性指任务在截止时间内完成。AUTOSAR OS 提供时间保护机制，用于监控任务/ISR 的执行时间和到达间隔等，在违反配置的时限时触发错误处理；这需要硬件定时器支持。AUTOSAR 的说明也指出，时间保护不覆盖 Category 1 ISR，且在 OS 启动之前不生效。",
              "en": "Real-time means completing within a deadline. AUTOSAR OS offers timing protection to monitor task/ISR execution times and arrival intervals and to raise error handling when configured limits are violated; this requires hardware timer support. AUTOSAR's documentation also notes that timing protection does not cover Category 1 ISRs and is not active before the OS starts."
            },
            "cites": [
              "auto-autosar-cp-sws-os",
              "auto-autosar-cp-rs-os"
            ]
          }
        ]
      },
      {
        "id": "os-application",
        "title": {
          "zh": "OS-Application 与工程取舍",
          "en": "OS-Applications and engineering trade-offs"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "OS-Application 把任务、ISR、报警和调度表等聚合成可独立信任与保护的单元；内存保护和服务保护依赖 OS-Application 的边界。",
                  "en": "An OS-Application groups tasks, ISRs, alarms and schedule tables into a unit that can be trusted and protected separately; memory and service protection rely on OS-Application boundaries."
                },
                "cites": [
                  "auto-elektrobit-os",
                  "auto-autosar-cp-sws-os"
                ]
              },
              {
                "text": {
                  "zh": "静态配置减少运行时不可预测性，但也意味着新增任务/服务通常要重新生成和集成；这与面向动态服务的 Adaptive 不同。",
                  "en": "Static configuration reduces runtime unpredictability but means added tasks or services usually require regeneration and integration — unlike Adaptive's dynamic service orientation."
                },
                "cites": [
                  "auto-autosar-cp-sws-os",
                  "auto-mathworks-platform-comparison"
                ]
              },
              {
                "text": {
                  "zh": "验证实时性需要测量最坏情况中断延迟、任务响应时间和 CPU 负载；仅凭主频或平均执行时间不能证明满足截止时间。",
                  "en": "Validating real-time behavior requires measuring worst-case interrupt latency, task response time and CPU load; clock frequency or average execution time alone cannot prove deadlines are met."
                },
                "cites": []
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "OSEK/VDX 规范（2.1 修订版 1，2000 年）用于说明历史基线；AUTOSAR OS 规范为 R24-11，两者在具体服务语义上可能略有差异，最新行为以 AUTOSAR 规范为准。",
          "en": "The OSEK/VDX specification (2.1 revision 1, 2000) is used for the historical baseline; the AUTOSAR OS specification is R24-11. The two can differ slightly in service semantics, and current behavior follows the AUTOSAR specification."
        },
        "cites": [
          "auto-osek-os21",
          "auto-autosar-cp-sws-os"
        ]
      },
      {
        "text": {
          "zh": "可扩展等级的定义来自 AUTOSAR 需求规范；Elektrobit 的中文资料用于解释 OS-Application 等概念，属于厂商教学材料，不代表对所有实现都成立。",
          "en": "Scalability-class definitions come from the AUTOSAR requirements specification; Elektrobit's Chinese material is used to explain concepts such as OS-Applications and is vendor training material, not a claim about every implementation."
        },
        "cites": [
          "auto-autosar-cp-rs-os",
          "auto-elektrobit-os"
        ]
      },
      {
        "text": {
          "zh": "时间保护/内存保护的具体错误反应和硬件依赖由具体实现与配置决定；本文未给出任何响应时间数值。",
          "en": "Concrete error reactions and hardware dependencies of timing and memory protection are implementation- and configuration-specific; no response-time numbers are given here."
        },
        "cites": [
          "auto-autosar-cp-sws-os"
        ]
      }
    ],
    "sources": [
      "auto-osek-os21",
      "auto-autosar-cp-sws-os",
      "auto-autosar-cp-rs-os",
      "auto-elektrobit-os",
      "auto-vector-task-scheduling",
      "auto-mathworks-platform-comparison"
    ]
  },
  "automotive/functional-safety": {
    "id": "functional-safety",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "汽车电子受 ISO 26262 功能安全、ISO/SAE 21434 网络安全与联合国 R155/R156 法规共同约束：前者防失效伤害，后两者要求组织级安全与更新管理体系。",
      "en": "Automotive electronics is shaped by ISO 26262 functional safety, ISO/SAE 21434 cybersecurity and UN R155/R156 regulations: the first prevents harm from failures, while the others require organizational security and software-update management systems."
    },
    "sections": [
      {
        "id": "iso26262",
        "title": {
          "zh": "ISO 26262：把风险转化为安全要求",
          "en": "ISO 26262: turning risk into safety requirements"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "ISO 26262 面向量产道路车辆中与安全相关的电子电气系统。它从危害分析与风险评估（HARA）出发，按严重度、暴露概率和可控性确定汽车安全完整性等级（ASIL A–D，D 最严格），再提出功能安全概念与技术安全要求，覆盖系统、硬件、软件层。标准以 V 模型为参考。",
              "en": "ISO 26262 applies to safety-related electrical/electronic systems in series-production road vehicles. It starts from hazard analysis and risk assessment (HARA), determines an Automotive Safety Integrity Level (ASIL A–D, with D the strictest) from severity, exposure and controllability, then derives the functional safety concept and technical safety requirements across system, hardware and software levels. The standard uses the V-model as a reference."
            },
            "cites": [
              "auto-iso-26262",
              "auto-iso-26262-3",
              "auto-nhtsa-asil",
              "auto-springer-asil",
              "auto-nen-iso26262-preview"
            ]
          }
        ]
      },
      {
        "id": "cybersecurity",
        "title": {
          "zh": "ISO/SAE 21434：全生命周期的网络安全",
          "en": "ISO/SAE 21434: cybersecurity across the lifecycle"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "ISO/SAE 21434:2021 规定道路车辆电子电气系统全生命周期的网络安全风险管理工程要求。它关注“网络安全工程”而非单一产品认证：威胁分析、风险评估、安全需求与验证贯穿整个生命周期。AUTOSAR 的安全概述指出，软件漏洞可导致未授权操控与权限提升；平台提供安全启动、安全通信、密钥存储等机制，但使用平台不等于完成合规。",
              "en": "ISO/SAE 21434:2021 specifies engineering requirements for cybersecurity risk management of road-vehicle E/E systems across the whole lifecycle. It concerns cybersecurity engineering rather than a single product certificate: threat analysis, risk assessment, security requirements and verification span the whole lifecycle. AUTOSAR's overviews note that software vulnerabilities can lead to unauthorized manipulation and privilege escalation; the platform offers secure boot, secure communication and key storage, but using it does not by itself establish compliance."
            },
            "cites": [
              "auto-iso-sae-21434",
              "auto-autosar-security-overview",
              "auto-autosar-safety-overview"
            ]
          }
        ]
      },
      {
        "id": "regulations",
        "title": {
          "zh": "法规：R155 与 R156 管的是“体系”",
          "en": "Regulation: R155 and R156 govern management systems"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "UNECE 世界车辆法规协调论坛（WP.29）通过的 UN R155 要求车辆制造商建立网络安全管理体系（CSMS），并凭 CSMS 合规证书完成型式批准；UN R156 针对软件更新，要求建立软件更新管理体系（SUMS），适用于允许软件更新的 M、N、O 等类别车辆。两份法规是 1958 年协定的附件，只在采纳它的缔约方市场生效；它们与 ISO/SAE 21434 等标准相关，但法规不等同于标准。",
              "en": "UN Regulation No. 155, adopted under the UNECE World Forum for Harmonization of Vehicle Regulations (WP.29), requires manufacturers to establish a Cyber Security Management System (CSMS) and to obtain a CSMS certificate of compliance for vehicle type approval. UN Regulation No. 156 addresses software updates and requires a Software Update Management System (SUMS); it applies to vehicle categories such as M, N and O that permit software updates. Both are annexed to the 1958 Agreement and take effect only in contracting-party markets that adopt them. They are related to standards such as ISO/SAE 21434, but a regulation is not a standard."
            },
            "cites": [
              "auto-unece-r155",
              "auto-unece-r156",
              "auto-iso-sae-21434"
            ]
          }
        ]
      },
      {
        "id": "safety-not-zero",
        "title": {
          "zh": "功能安全不是“零故障”",
          "en": "Functional safety is not zero failure"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "功能安全追求把失效危害风险降到可接受水平，而非保证器件永不出错。ISO 26262 按 ASIL 分级规定开发严格度：ASIL 越高，对需求、设计、验证、确认和管理的要求越严。AUTOSAR 的 Adaptive 安全概述提醒：使用 Adaptive Platform 并不蕴含 ISO 26262-10 合规，平台安全机制不能替代系统级的安全论证。",
              "en": "Functional safety aims to reduce the risk of harm from E/E system failures to an acceptable level, not to guarantee that components never fail. ISO 26262 scales process rigor with ASIL: higher ASIL means stricter requirements for specifications, design, verification, confirmation and management. AUTOSAR's Adaptive safety overview warns that using the Adaptive Platform does not imply ISO 26262-10 compliance; platform safety mechanisms cannot replace system-level safety argumentation."
            },
            "cites": [
              "auto-iso-26262",
              "auto-autosar-safety-overview",
              "auto-springer-asil"
            ]
          }
        ]
      },
      {
        "id": "practice",
        "title": {
          "zh": "落到工程实践：并行而非割裂",
          "en": "In practice: parallel, not siloed"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "安全计划：项目启动时定义安全生命周期、角色与安全案例；安全活动与常规开发同步。",
                  "en": "Safety planning: define the safety lifecycle, roles and safety case at project start; safety activities run alongside normal development."
                },
                "cites": [
                  "auto-nen-iso26262-preview",
                  "auto-iso-26262"
                ]
              },
              {
                "text": {
                  "zh": "安全与信息安全相互作用：攻击可造成安全危害，安全机制也可能成为攻击面，两项分析应交叉检查。",
                  "en": "Safety and security interact: an attack can cause safety harm, and safety mechanisms can become attack surfaces; the two analyses should cross-check."
                },
                "cites": [
                  "auto-autosar-safety-overview",
                  "auto-autosar-security-overview"
                ]
              },
              {
                "text": {
                  "zh": "供应商与证据：供应商需提供安全手册、假设条件和使用限制；整车厂将其纳入系统安全分析，形成可追溯的安全案例。平台不保证其上应用自动合规。",
                  "en": "Suppliers and evidence: suppliers provide safety manuals, assumptions of use and restrictions; the OEM incorporates them into system safety analysis to build a traceable safety case. The platform does not make applications built on it automatically compliant."
                },
                "cites": [
                  "auto-autosar-safety-overview",
                  "auto-nen-iso26262-preview"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "ISO 26262、ISO/SAE 21434 的正式文本需通过 ISO 或各国标准机构获取；本文依据 ISO 官方页面摘要、标准机构预览以及 AUTOSAR 的说明文档，不逐条引用条款。",
          "en": "The official texts of ISO 26262 and ISO/SAE 21434 must be obtained from ISO or national standards bodies; this entry relies on ISO official-page abstracts, standards-body previews and AUTOSAR explanatory documents rather than clause-by-clause citation."
        },
        "cites": [
          "auto-iso-26262",
          "auto-iso-sae-21434",
          "auto-nen-iso26262-preview"
        ]
      },
      {
        "text": {
          "zh": "ASIL A–D 与 QM 分类的解释参考了二手专业资料（NHTSA 报告、Springer 章节）；ASIL 评估的完整规则以 ISO 26262-3 原文为准。",
          "en": "The explanation of ASIL A–D and QM draws on secondary expert sources (an NHTSA report and a Springer chapter); the complete ASIL determination rules are defined in ISO 26262-3 itself."
        },
        "cites": [
          "auto-nhtsa-asil",
          "auto-springer-asil",
          "auto-iso-26262-3"
        ]
      },
      {
        "text": {
          "zh": "R155/R156 的适用性取决于国家/地区对 1958 年协定的采纳以及具体实施细则；本文仅依据 UNECE 发布的法规文本作概述，不构成法律或认证意见。",
          "en": "Applicability of R155/R156 depends on a country's or region's adoption of the 1958 Agreement and on implementing rules; this overview relies on UNECE-published regulation texts and is not legal or certification advice."
        },
        "cites": [
          "auto-unece-r155",
          "auto-unece-r156"
        ]
      },
      {
        "text": {
          "zh": "AUTOSAR 的 Safety Overview 为 R21-11 版本，安全概述与 Security Overview 属平台说明材料，具体安全机制是否可用取决于版本和配置。",
          "en": "The AUTOSAR Safety Overview cited is R21-11; the AUTOSAR safety and security overviews are platform explanatory material, and availability of specific mechanisms depends on release and configuration."
        },
        "cites": [
          "auto-autosar-safety-overview",
          "auto-autosar-security-overview"
        ]
      }
    ],
    "sources": [
      "auto-iso-26262",
      "auto-iso-26262-3",
      "auto-nhtsa-asil",
      "auto-springer-asil",
      "auto-nen-iso26262-preview",
      "auto-iso-sae-21434",
      "auto-autosar-security-overview",
      "auto-unece-r155",
      "auto-unece-r156",
      "auto-autosar-safety-overview"
    ]
  },
  "learning/zero-to-one": {
    "id": "zero-to-one",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "嵌入式零基础入门路线：先补 C 与工具链，再用一块开发板完成从点灯到通信的最小闭环，最后补计算机组成与项目习惯。顺序属于编辑建议，可按条件调整。",
      "en": "An embedded-systems starting route for complete beginners: build C and tooling foundations, close a minimal loop from blinking an LED to communication on one development board, then add computer architecture and project habits. The ordering is editorial advice and can be adapted."
    },
    "sections": [
      {
        "id": "foundation-c-tooling",
        "title": {
          "zh": "地基：C 与工具链",
          "en": "Foundation: C and tooling"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "先学一门 C，并同步熟悉命令行与版本控制。哈佛 CS50 的 C 周讲源码、机器码、编译器、数据类型与循环等主题；MIT Missing Semester 覆盖 shell、Git 等版本控制、文本编辑与测试工具。编辑建议：用两三周写熟指针、结构体和数组，并坚持用 Git 保存小步改动，再进入单片机。",
              "en": "Start with one language, C, while getting comfortable with the command line and version control. Harvard CS50's C week covers source code, machine code, compilers, data types, loops and related topics; MIT's Missing Semester covers the shell, version control such as Git, text editing and testing tools. Editorial advice: spend two or three weeks becoming fluent with pointers, structs and arrays, and commit small changes with Git before moving to microcontrollers."
            },
            "cites": [
              "lrn-cs50-c",
              "lrn-missing-semester"
            ]
          }
        ]
      },
      {
        "id": "first-board-loop",
        "title": {
          "zh": "上手：一块板走通闭环",
          "en": "Hands-on: close the loop on one board"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "选一块官方入门板，只装一套厂商工具链，完成编译、烧录、在线调试三步。ST 的 STM32 分步入门从安装工具和在 STM32CubeIDE 中运行第一个工程讲起，STM32 MOOCs 也提供由 ST 专家讲授的免费课程。编辑建议：第一个目标是让 LED 按按键节奏闪烁，并记录每一步命令与现象；不要同时换板、换 IDE、换芯片。",
              "en": "Pick one official starter board and install a single vendor toolchain; then compile, flash and debug online. ST's step-by-step STM32 introduction starts with installing tools and running a first project in STM32CubeIDE, and STM32 MOOCs offer free courses taught by ST experts. Editorial advice: make your first goal an LED blinking at a button-controlled rhythm, record each command and observation, and avoid changing boards, IDEs and chips at the same time."
            },
            "cites": [
              "lrn-stm32-step",
              "lrn-stm32-moocs"
            ]
          }
        ]
      },
      {
        "id": "from-code-to-machine",
        "title": {
          "zh": "补全：从代码到机器",
          "en": "Connect code to the machine"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "能点灯之后，补数字逻辑、CPU 与存储器的基本概念；中断、定时器等机制则回到开发板上理解。Nand2Tetris 用 12 个递进的项目，带学习者从逻辑门搭到一台完整计算机。编辑建议：把它当作每周固定的动手练习，而不是一次读完的理论课；每完成一层，就用一句话说明它如何支撑板上的程序。",
              "en": "After blinking an LED, add basic concepts of digital logic, CPU and memory; learn mechanisms such as interrupts and timers back on the board. Nand2Tetris uses 12 progressive projects to guide learners from logic gates to a complete computer. Editorial advice: treat it as a fixed weekly hands-on practice rather than a theory course to read in one sitting; after each layer, explain in one sentence how it supports the program on your board."
            },
            "cites": [
              "lrn-nand2tetris"
            ]
          }
        ]
      },
      {
        "id": "milestones-and-habits",
        "title": {
          "zh": "里程碑：用成果驱动",
          "en": "Milestones: let outputs drive"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "把接下来六到八周拆成可验收的小目标，例如 GPIO 点灯、按键中断、定时器、UART 打印、PWM 调光、I2C 或 SPI 读取传感器。每个目标都留下接线图、可复现步骤、失败记录和复盘。编辑建议：不追求外设数量，先做到能独立复现并讲清一个完整项目，再考虑 RTOS 或第二块平台。",
              "en": "Break the next six to eight weeks into verifiable small goals, for example GPIO blinking, button interrupts, timers, UART printing, PWM dimming, and reading a sensor over I2C or SPI. For every goal, keep a wiring diagram, reproducible steps, a record of failures and a retrospective. Editorial advice: do not chase peripheral count; first become able to reproduce and explain one complete project independently, then consider an RTOS or a second platform."
            },
            "cites": []
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "入门顺序、时间安排与里程碑均为编辑建议，没有得到对照实验或官方教学研究的验证；列出的课程与厂商资源只说明可用的学习材料和内容，不代表唯一或最优路径。",
          "en": "The learning order, time estimates and milestones are editorial advice, not validated by controlled studies or official teaching research; the listed courses and vendor resources only describe available materials and their content, not the only or best path."
        },
        "cites": [
          "lrn-cs50-c",
          "lrn-missing-semester",
          "lrn-stm32-step",
          "lrn-stm32-moocs",
          "lrn-nand2tetris"
        ]
      },
      {
        "text": {
          "zh": "各课程与厂商页面的描述来自其官方页面或检索摘要，未经独立第三方复核；CS50 为 2026 秋季课程页，内容可能随学期更新，STM32 分步入门与 Nand2Tetris 的项目数量本次仅通过检索摘要核对。",
          "en": "Descriptions of each course or vendor page come from official pages or search excerpts and were not independently reviewed by third parties; the CS50 page is for Fall 2026 and may change by term, while the STM32 step-by-step page and the Nand2Tetris project count were checked only through search excerpts in this review."
        },
        "cites": [
          "lrn-cs50-c",
          "lrn-missing-semester",
          "lrn-stm32-step",
          "lrn-stm32-moocs",
          "lrn-nand2tetris"
        ]
      }
    ],
    "sources": [
      "lrn-cs50-c",
      "lrn-missing-semester",
      "lrn-stm32-step",
      "lrn-stm32-moocs",
      "lrn-nand2tetris"
    ]
  },
  "learning/stm32-to-rtos": {
    "id": "stm32-to-rtos",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "从 51 或 STM32 裸机过渡到 RTOS：先用裸机练中断、定时器与状态机，判断何时需要多任务，再学任务、队列与同步，最后做一次小型迁移。顺序为编辑建议，是否采用 RTOS 取决于时序与资源约束。",
      "en": "A practical order for moving from 8051 or STM32 bare-metal programming to an RTOS: first practise interrupts, timers and state machines on bare metal, decide whether multitasking is needed, then learn tasks, queues and synchronization, and finally validate with a small migration. The order is editorial advice; whether to adopt an RTOS depends on timing and resource constraints."
    },
    "sections": [
      {
        "id": "when-is-rtos-warranted",
        "title": {
          "zh": "先判断要不要上 RTOS",
          "en": "Decide whether an RTOS is warranted"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "RTOS 通常用于需要在严格时间限制内响应外部事件的嵌入式系统。BayLibre 提醒，像 Zephyr 这样的 RTOS 比裸机更重，迁移前要评估实时性能与资源约束。编辑建议：若超级循环加状态机已能稳定满足时序，先把裸机做好；当多个事件相互阻塞、响应难以保证时，再考虑 RTOS。",
              "en": "An RTOS is commonly used in embedded systems that must respond to external events within tight timing constraints. BayLibre notes that an RTOS such as Zephyr is heavier than bare metal, so real-time performance and resource constraints must be assessed before migrating. Editorial advice: if a super loop plus state machines already meet timing reliably, keep improving the bare-metal design; consider an RTOS when multiple events block one another and response timing becomes hard to guarantee."
            },
            "cites": [
              "lrn-freertos-rtos-fundamentals",
              "lrn-baylibre-zephyr-migration"
            ]
          }
        ]
      },
      {
        "id": "bare-metal-skills",
        "title": {
          "zh": "裸机阶段练什么",
          "en": "What to practise on bare metal"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "从 51 到 STM32，重点不是背寄存器，而是形成可迁移的工程能力：读数据手册与参考手册，配置 GPIO、定时器、UART 与中断，用状态机消除阻塞延时，并掌握断点、串口日志等调试手段。编辑建议：先独立完成一个含按键、定时与串口输出的裸机项目，能解释每个中断何时发生，再进入 RTOS。",
              "en": "Moving from 8051 to STM32 is less about memorizing registers than building transferable engineering skills: read datasheets and reference manuals, configure GPIO, timers, UART and interrupts, use state machines to remove blocking delays, and become comfortable with debugging aids such as breakpoints and serial logs. Editorial advice: first complete a bare-metal project with buttons, timing and serial output on your own, and be able to explain when each interrupt fires, before starting with an RTOS."
            },
            "cites": []
          }
        ]
      },
      {
        "id": "four-rtos-ideas",
        "title": {
          "zh": "RTOS 入门抓四件事",
          "en": "Four core RTOS ideas"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "先按 FreeRTOS 快速入门跑通一个官方演示工程，再理解任务与优先级调度、队列通信、信号量与互斥量、中断与任务交互。ST 的 UM1722 说明如何在 STM32Cube 上使用 FreeRTOS 构建应用。编辑建议：每学一个机制，都在板上写一个最小可复现例子，重点观察任务何时阻塞、何时被唤醒，以及共享数据如何保护。",
              "en": "First get an official demo running with the FreeRTOS quick start guide, then understand tasks and priority scheduling, queue-based communication, semaphores and mutexes, and interaction between interrupts and tasks. ST's UM1722 explains how to build applications with FreeRTOS on STM32Cube. Editorial advice: for each mechanism, write a minimal reproducible example on the board and focus on when a task blocks, when it is woken, and how shared data is protected."
            },
            "cites": [
              "lrn-freertos-quick-start",
              "lrn-freertos-rtos-fundamentals",
              "lrn-st-um1722"
            ]
          }
        ]
      },
      {
        "id": "migration-practice",
        "title": {
          "zh": "用一个迁移练习收尾",
          "en": "Finish with a migration exercise"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "把已有裸机项目当迁移练习：识别主要任务、中断、共享资源和硬件依赖，把主循环里的功能改成独立任务，用互斥量等机制保护共享外设。完成后记录任务栈、CPU 占用、最坏响应时间与死锁风险。编辑建议：首次迁移只拆两到三个任务，用队列在任务间传递数据；若项目需要网络、蓝牙等完整组件，再评估 Zephyr 等 RTOS 生态。",
              "en": "Treat an existing bare-metal project as a migration exercise: identify the main tasks, interrupts, shared resources and hardware dependencies; turn functions from the main loop into independent tasks; protect shared peripherals with mechanisms such as mutexes. Record task stacks, CPU usage, worst-case response time and deadlock risk. Editorial advice: split off only two or three tasks in the first migration and pass data between tasks through queues; if the project needs fuller components such as networking or Bluetooth, then evaluate an RTOS ecosystem such as Zephyr."
            },
            "cites": [
              "lrn-baylibre-zephyr-migration"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "从裸机到 RTOS 的学习顺序、时间投入和首个迁移项目规模是编辑建议，未做对照验证；FreeRTOS 与 ST 文档说明 RTOS 概念、演示工程和 STM32Cube 上的用法，不规定这一教学顺序。",
          "en": "The learning order from bare metal to an RTOS, the time investment and the size of the first migration project are editorial advice without controlled validation; the FreeRTOS and ST documents explain RTOS concepts, demo projects and usage on STM32Cube, not this teaching sequence."
        },
        "cites": [
          "lrn-freertos-rtos-fundamentals",
          "lrn-freertos-quick-start",
          "lrn-st-um1722",
          "lrn-baylibre-zephyr-migration"
        ]
      },
      {
        "text": {
          "zh": "BayLibre 的文章以其客户迁移经验和服务方案为背景，并以 Zephyr 为例，可能带有方案倾向；其“Zephyr 这类 RTOS 比裸机更重、迁移前应先评估约束”的提醒与官方文档相容，但迁移收益未独立评估。ST UM1722 为 PDF，本次只核对检索摘要，未逐页阅读；FreeRTOS 页面正文由脚本渲染，本次依据页面标题与检索摘要核对。",
          "en": "BayLibre's article draws on its customer migration experience and service offerings and uses Zephyr as its example, so it may carry a solution bias; its warning that an RTOS such as Zephyr is heavier than bare metal and that constraints should be assessed first is compatible with official documentation, but migration benefits were not independently evaluated. UM1722 is a PDF checked only through search excerpts, not read page by page; FreeRTOS page bodies are script-rendered and were checked through page titles and search excerpts."
        },
        "cites": [
          "lrn-baylibre-zephyr-migration",
          "lrn-st-um1722",
          "lrn-freertos-rtos-fundamentals",
          "lrn-freertos-quick-start"
        ]
      }
    ],
    "sources": [
      "lrn-freertos-rtos-fundamentals",
      "lrn-baylibre-zephyr-migration",
      "lrn-freertos-quick-start",
      "lrn-st-um1722"
    ]
  },
  "learning/reading-papers": {
    "id": "reading-papers",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "论文读问题与方法，标准查版本与要求，产业报告看方法与利益相关方。本文给出三类材料的阅读顺序，并标明哪些是编辑建议。",
      "en": "Read papers for questions and methods, standards for editions and requirements, and industry reports for methodology and stakeholders. This entry offers a reading order for the three kinds of material and marks which parts are editorial advice."
    },
    "sections": [
      {
        "id": "papers-three-pass",
        "title": {
          "zh": "读论文：三遍法与问题清单",
          "en": "Papers: the three-pass method and a question list"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "读论文先明确目的。Keshav 的三遍法建议：第一遍用五到十分钟看标题、摘要、引言、章节标题和结论，判断是否相关；第二遍用至多一小时抓住论证与证据；第三遍再核对细节、复现思路并挑错。PLOS 的十条规则补充：先定自己的阅读目标，再问作者想解决什么、方法是什么、数据支持什么结论。编辑建议：多数论文停在第二遍，只有复现或评审时才做第三遍。",
              "en": "Start by clarifying your purpose. Keshav's three-pass method advises: in the first pass, spend five to ten minutes on the title, abstract, introduction, section headings and conclusions to judge relevance; in the second, take up to an hour to grasp the argument and evidence; in the third, verify details, consider reproducing the work and look for flaws. PLOS's ten rules add: set your own reading goal, then ask what problem the authors wanted to solve, what methods they used and what conclusions the data support. Editorial advice: stop after the second pass for most papers; do the third only when you need to reproduce or review the work."
            },
            "cites": [
              "lrn-keshav-paper",
              "lrn-plos-ten-rules"
            ]
          }
        ]
      },
      {
        "id": "standards-version-modal-verbs",
        "title": {
          "zh": "读标准：先确认效力，再抠动词",
          "en": "Standards: check status first, then modal verbs"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "标准不是论文，而是共同遵守的约定。先看标准号、版本、适用范围、规范性引用文件与术语定义，再读要求条款。IEEE SA 说明 shall 表示强制要求、should 表示建议；ISO 的编写规则把 shall 用于表达要求，把 must 用于外部约束。编辑建议：引用时写明标准号与年份，并核对是否已修订或废止；IEEE SA 指出标准会持续维护，不可默认旧版仍有效。",
              "en": "A standard is not a paper; it states agreements meant to be followed in common. Check the designation, edition, scope, normative references and definitions first, then read the requirement clauses. IEEE SA explains that shall denotes a mandatory requirement and should a recommendation; ISO's drafting rules use shall to express requirements and must for external constraints. Editorial advice: cite the standard number and year, and check whether the edition has been revised or withdrawn; IEEE SA notes that standards are maintained over time, so never assume an old edition is still current."
            },
            "cites": [
              "lrn-ieee-standards-made",
              "lrn-iso-house-style"
            ]
          }
        ]
      },
      {
        "id": "reports-methodology",
        "title": {
          "zh": "读产业报告：先看它是怎么做出来的",
          "en": "Industry reports: first ask how they were produced"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "产业报告常混合事实、预测与厂商评价，先分清作者立场与赞助方，再找研究方法。例如 Gartner 魔力象限用“执行能力”和“愿景完整性”两个维度及加权指标评估厂商并绘制矩阵；结果应视为特定方法下的判断，而非市场定论。Pew 研究中心则强调抽样调查的样本代表性与加权。编辑建议：引用数字前至少核对样本、口径、时间与资助方。",
              "en": "Industry reports often mix facts, forecasts and vendor evaluations, so separate the author's position and sponsors from the research method. Gartner's Magic Quadrant, for example, evaluates vendors using weighted criteria across two dimensions, Ability to Execute and Completeness of Vision, and plots them in a matrix; treat the result as a judgment under a specific method, not settled market truth. Pew Research Center stresses sample representativeness and weighting for sample surveys. Editorial advice: before citing a number, check at least the sample, definitions, date and funders."
            },
            "cites": [
              "lrn-gartner-mq-methodology",
              "lrn-pew-survey-faq"
            ]
          }
        ]
      },
      {
        "id": "evidence-table",
        "title": {
          "zh": "做成自己的证据表",
          "en": "Build your own evidence table"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "读完后用一张表记下来源与类型、研究问题或适用范围、样本与方法、主要结论、局限，以及对自己项目的意义。论文看方法与数据，标准看版本与要求，产业报告看利益相关方与统计口径。PLOS 作者建议做笔记、与他人讨论并回到被引文献。编辑建议：每次阅读围绕一个决策问题，例如“这项技术能否用于我的微控制器”，以免变成摘抄。",
              "en": "After reading, keep a table with the source and type, research question or scope, sample and method, main conclusions, limitations, and implications for your own project. For papers focus on methods and data, for standards on edition and requirements, and for industry reports on stakeholders and statistical definitions. The PLOS authors recommend taking notes, discussing with others and following cited references. Editorial advice: anchor each reading to one decision question, such as whether a technology fits your microcontroller, so the exercise does not become copying."
            },
            "cites": [
              "lrn-plos-ten-rules"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "三类材料的阅读顺序与证据表是编辑整合建议；Keshav 与 PLOS 给出的是经验性阅读方法，没有对照实验证明三遍法或十条规则最优，具体遍数与时长仅为原文建议。",
          "en": "The reading order across the three material types and the evidence table are editorial synthesis; Keshav and PLOS offer experience-based reading methods, and no controlled experiment shows the three-pass method or ten rules to be optimal; the pass counts and durations are only the authors' advice."
        },
        "cites": [
          "lrn-keshav-paper",
          "lrn-plos-ten-rules",
          "lrn-ieee-standards-made",
          "lrn-gartner-mq-methodology",
          "lrn-pew-survey-faq",
          "lrn-iso-house-style"
        ]
      },
      {
        "text": {
          "zh": "Keshav、ISO、Gartner 页面直连返回 403，本次依据检索摘要核对相应摘要或要点；Pew 页面正文被截断，依据检索摘要核对。Gartner 的双维度与加权指标仅适用于其魔力象限，不可外推到所有产业报告；ISO 与 IEEE 的用词规则各自适用于其文件体系，也不代表所有标准组织。",
          "en": "Direct fetches of the Keshav, ISO and Gartner pages returned 403, so their abstracts or key points were checked through search excerpts; the Pew page body was truncated and checked through search excerpts. Gartner's two dimensions and weighted criteria apply only to its Magic Quadrant and cannot be generalized to all industry reports; the wording rules of ISO and IEEE each apply within their own document systems and do not speak for every standards body."
        },
        "cites": [
          "lrn-keshav-paper",
          "lrn-iso-house-style",
          "lrn-gartner-mq-methodology",
          "lrn-pew-survey-faq",
          "lrn-ieee-standards-made"
        ]
      }
    ],
    "sources": [
      "lrn-keshav-paper",
      "lrn-plos-ten-rules",
      "lrn-ieee-standards-made",
      "lrn-iso-house-style",
      "lrn-gartner-mq-methodology",
      "lrn-pew-survey-faq"
    ]
  },
  "learning/project-to-resume": {
    "id": "project-to-resume",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "讲清项目经历：面向目标岗位选素材，用“做了什么、怎么做、结果如何”写简历，再用 STAR 结构应对追问。方法来自高校职业中心，具体表达与量化口径属于编辑建议。",
      "en": "Explain project experience clearly: select material for the target role, write resume bullets around what you did, how you did it and what resulted, then use the STAR structure to handle follow-up questions. The methods come from university career centers; specific wording and measurement choices are editorial advice."
    },
    "sections": [
      {
        "id": "target-role-and-evidence",
        "title": {
          "zh": "先定岗位，再选素材",
          "en": "Target the role, then select evidence"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "简历不是经历清单，而是针对目标岗位的论证。哈佛职业中心建议按职位调整简历，突出最强能力，用具体、主动、以事实和量化结果说话的语言，便于快速扫读。MIT 职业中心也提醒雇主只会快速浏览，宜用一到两行的要点呈现经历。编辑建议：对照招聘描述挑出两到三个最相关的项目，每个先用一句话说明你解决了什么问题、担任何种角色。",
              "en": "A resume is not an inventory of experiences but an argument for a target role. Harvard's career center advises tailoring it to the position, highlighting your strongest abilities, and using specific, active, fact-based and quantified language that is easy to scan. MIT's career center also notes that employers only scan quickly, so experience should appear in one- to two-line bullet points. Editorial advice: against the job description, pick the two or three most relevant projects and first state in one sentence what problem you solved and what role you played."
            },
            "cites": [
              "lrn-harvard-resume",
              "lrn-mit-capd-skills"
            ]
          }
        ]
      },
      {
        "id": "action-and-result-bullets",
        "title": {
          "zh": "把项目写成动作与结果",
          "en": "Write each project as action and result"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "每条经历都写清你做了什么、怎么做、结果如何。MIT 职业中心建议用数字展示影响：金额、百分比变化或工作规模，例如“把医疗设备射频辐射降低 50%”就同时给出动作与结果。哈佛指南也强调具体、主动、以事实和量化结果说话，避免只写职责。编辑建议：没有商业指标时，改用可测的工程指标，如启动时间、功耗、误码率、内存占用或测试覆盖率，并注明测试条件。",
              "en": "For every experience, make clear what you did, how you did it and what resulted. MIT's career center advises quantifying impact through money, percentage change or scale of work; its example of reducing radio-frequency emissions of medical equipment by 50% gives both action and result. Harvard's guide likewise stresses specific, active, fact-based and quantified language instead of duties alone. Editorial advice: when business metrics are unavailable, use measurable engineering metrics such as startup time, power consumption, bit error rate, memory use or test coverage, and state the test conditions."
            },
            "cites": [
              "lrn-mit-capd-skills",
              "lrn-harvard-resume"
            ]
          }
        ]
      },
      {
        "id": "star-story",
        "title": {
          "zh": "用 STAR 讲成故事",
          "en": "Tell it as a STAR story"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "面试时可用 STAR 结构：Situation 情境、Task 任务、Action 行动、Result 结果。UGA 职业中心强调情境要具体、行动要用“我”说明个人贡献、结果要说明达成了什么；MIT 职业中心也把 STAR 列为行为面试的准备方法。编辑建议：简历上写两三条要点，面试时展开为一到两分钟的故事，并准备“如果重做会如何改进”的追问。",
              "en": "In interviews, use the STAR structure: Situation, Task, Action and Result. The University of Georgia career center stresses a specific situation, describing your own contribution with I in the action, and stating what was achieved in the result; MIT's career center also presents STAR as a way to prepare for behavioral interviews. Editorial advice: keep two or three bullets on the resume, expand them into a one- to two-minute story in the interview, and prepare for the follow-up question of what you would improve if you did it again."
            },
            "cites": [
              "lrn-uga-star",
              "lrn-mit-capd-interviewing"
            ]
          }
        ]
      },
      {
        "id": "defend-with-evidence",
        "title": {
          "zh": "用证据接受追问",
          "en": "Defend every claim with evidence"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "每个数字与“独立完成、主导、协作”等表述都要有证据：原理图、代码提交、测试记录、演示视频或导师评价。哈佛指南提醒简历要让人快速看到结果，不要堆砌形容词；UGA 职业中心建议结果不理想时说明学到了什么。编辑建议：不写“精通”或夸大贡献；能量化就写条件和口径，不能量化就写具体决策与交付物，并请同伴按 STAR 追问一遍，删去经不起追问的句子。",
              "en": "Every number and every claim such as independently completed, led or collaborated needs evidence: schematics, code commits, test records, a demo video or a mentor's evaluation. Harvard's guide reminds candidates to let results stand out and avoid piling up adjectives; the University of Georgia career center suggests explaining what was learned when a result was less positive. Editorial advice: do not write expert or exaggerate contributions; if you can quantify, state conditions and definitions, and if not, describe specific decisions and deliverables; ask a peer to probe with STAR and delete claims that do not survive."
            },
            "cites": [
              "lrn-harvard-resume",
              "lrn-uga-star"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "简历与面试建议来自 MIT、哈佛与 UGA 职业中心的公开指南，属于职业服务经验，不是对招聘结果的因果研究；量化措辞与追问示例为编辑改写。",
          "en": "The resume and interview advice comes from public guides by the MIT, Harvard and UGA career centers; it reflects career-services experience rather than causal research on hiring outcomes, and the quantified wording and follow-up examples are editorial adaptations."
        },
        "cites": [
          "lrn-harvard-resume",
          "lrn-mit-capd-skills",
          "lrn-mit-capd-interviewing",
          "lrn-uga-star"
        ]
      },
      {
        "text": {
          "zh": "四份来源均为美国高校职业中心材料，视角偏美国校园招聘；行业、地区与公司的格式偏好可能不同，投递前应以目标岗位要求为准。STAR 结构在 UGA 与 MIT 两份独立来源中均有说明并相互印证；MIT 页面正文被截断，本次核对页面说明文字与检索摘要。",
          "en": "All four sources are U.S. university career-center materials with a U.S. campus-recruiting perspective; format preferences vary by industry, region and employer, so follow the target role's requirements. STAR is explained by two independent sources, UGA and MIT, and those accounts corroborate each other; the MIT page body was truncated and was checked through page descriptions and search excerpts."
        },
        "cites": [
          "lrn-harvard-resume",
          "lrn-mit-capd-skills",
          "lrn-mit-capd-interviewing",
          "lrn-uga-star"
        ]
      }
    ],
    "sources": [
      "lrn-harvard-resume",
      "lrn-mit-capd-skills",
      "lrn-mit-capd-interviewing",
      "lrn-uga-star"
    ]
  },
  "industry/value-chain": {
    "id": "value-chain",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "一颗嵌入式芯片从指令集与设计工具出发，经过芯片设计、晶圆制造、封装测试，再以模组或方案进入终端设备。看清每个环节由谁承担、靠什么收费，比记住公司排名更能理解这条产业链。",
      "en": "An embedded chip starts with instruction-set designs and design tools, passes through chip design, wafer manufacturing and packaging and test, and reaches end devices as a module or solution. Understanding who performs each step and how they charge for it explains this industry chain better than memorising company rankings."
    },
    "sections": [
      {
        "id": "ip-and-eda",
        "title": {
          "zh": "起点：IP 与 EDA 工具",
          "en": "Starting with IP and EDA tools"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "产业链上游是知识产权（IP）与电子设计自动化（EDA）工具。Arm 的核心业务是把 CPU、GPU 等 IP 授权给芯片公司：据其 2025 财年报告，客户通常先支付许可费，并在每颗包含 Arm 技术的芯片出货时支付版税。Synopsys 等 EDA 厂商提供从设计、验证到签核的软件，同时供应接口、存储等 IP，让设计团队不必从晶体管重新造起。",
              "en": "At the upstream end sit intellectual property (IP) and electronic design automation (EDA) tools. Arm's core business is licensing CPU, GPU and other IP to chip companies. According to its fiscal 2025 report, customers typically pay a licence fee and then a royalty for every chip containing Arm technology that ships. EDA vendors such as Synopsys supply software for design, verification and signoff, as well as IP for interfaces and memory, so design teams need not start from transistors."
            },
            "cites": [
              "ient-arm-about",
              "ient-arm-20f-2025",
              "ient-synopsys-about"
            ]
          }
        ]
      },
      {
        "id": "design-foundry-idm",
        "title": {
          "zh": "设计、代工与 IDM",
          "en": "Design, foundry and IDM"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "芯片公司利用这些 IP 与工具完成架构、验证与版图，再把设计交给工厂。台积电是“纯代工”模式：它不设计、也不以自有品牌销售芯片，只替客户制造，因此不与客户竞争（台积电 2025 年年报）。另一种组织是 IDM：以意法半导体（ST）为例，公司在年报中称自己为 IDM，设计并制造产品，产能既有自有工厂，也有选定的外部合作伙伴。",
              "en": "Chip companies use that IP and those tools to define architecture, verify and lay out a design, then hand it to a factory. TSMC is a pure-play foundry: it does not design or sell chips under its own brand and only manufactures for customers, so it does not compete with them (TSMC 2025 annual report). The other model is the integrated device manufacturer (IDM): STMicroelectronics, for example, calls itself an IDM, designs and manufactures products, and uses both in-house fabs and selected external partners."
            },
            "cites": [
              "ient-tsmc-ar2025",
              "ient-st-ar2024"
            ]
          }
        ]
      },
      {
        "id": "packaging-modules",
        "title": {
          "zh": "封装、测试与模组",
          "en": "Packaging, test and modules"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "晶圆还要切割、封装和测试。日月光（ASE）等封测代工厂（OSAT）提供倒装、打线、晶圆级与系统级封装，以及功能和可靠性测试。再往下，移远通信、u-blox 等模组厂商把芯片、射频前端、天线与软件集成为蜂窝、GNSS、Wi-Fi/蓝牙模组，设备厂商可以直接在此基础上开发整机。",
              "en": "Wafers still have to be diced, packaged and tested. Outsourced semiconductor assembly and test (OSAT) providers such as ASE offer flip-chip, wire-bond, wafer-level and system-in-package options, plus functional and reliability testing. Further down, module vendors such as Quectel and u-blox combine chips, radio front ends, antennas and software into cellular, GNSS and Wi-Fi/Bluetooth modules, so equipment makers can build products on top of them."
            },
            "cites": [
              "ient-ase-about",
              "ient-quectel-brochure",
              "ient-ublox-about"
            ]
          }
        ]
      },
      {
        "id": "chain-map",
        "title": {
          "zh": "一张简化的产业链地图",
          "en": "A simplified chain map"
        },
        "blocks": [
          {
            "type": "table",
            "headers": [
              {
                "zh": "环节",
                "en": "Stage"
              },
              {
                "zh": "代表角色",
                "en": "Representative players"
              },
              {
                "zh": "主要交付物或收费方式",
                "en": "Main deliverable or how value is charged"
              }
            ],
            "rows": [
              {
                "cells": [
                  {
                    "zh": "IP 与 EDA",
                    "en": "IP and EDA"
                  },
                  {
                    "zh": "Arm、Synopsys",
                    "en": "Arm, Synopsys"
                  },
                  {
                    "zh": "IP 许可费与按芯片版税、EDA 工具许可",
                    "en": "IP licence fees and per-chip royalties; EDA tool licences"
                  }
                ],
                "cites": [
                  "ient-arm-20f-2025",
                  "ient-synopsys-about"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "芯片设计",
                    "en": "Chip design"
                  },
                  {
                    "zh": "Fabless 设计公司、IDM 的设计部门",
                    "en": "Fabless design companies and IDM design teams"
                  },
                  {
                    "zh": "芯片产品；Fabless 通常把设计交给晶圆厂代工",
                    "en": "Chip products; fabless firms typically hand designs to a foundry"
                  }
                ],
                "cites": [
                  "ient-tsmc-ar2025",
                  "ient-st-ar2024"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "晶圆制造",
                    "en": "Wafer manufacturing"
                  },
                  {
                    "zh": "台积电（纯代工）、ST（IDM 自有产线）",
                    "en": "TSMC (pure-play foundry), ST (IDM with in-house fabs)"
                  },
                  {
                    "zh": "晶圆制造服务，或自有品牌芯片",
                    "en": "Wafer manufacturing services, or own-brand chips"
                  }
                ],
                "cites": [
                  "ient-tsmc-ar2025",
                  "ient-st-ar2024"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "封装与测试",
                    "en": "Packaging and test"
                  },
                  {
                    "zh": "日月光（OSAT）",
                    "en": "ASE (OSAT)"
                  },
                  {
                    "zh": "封装、测试与系统组装服务",
                    "en": "Packaging, test and system assembly services"
                  }
                ],
                "cites": [
                  "ient-ase-about"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "模组与方案",
                    "en": "Modules and solutions"
                  },
                  {
                    "zh": "移远通信、u-blox",
                    "en": "Quectel, u-blox"
                  },
                  {
                    "zh": "无线与定位模组、天线、软件",
                    "en": "Wireless and positioning modules, antennas and software"
                  }
                ],
                "cites": [
                  "ient-quectel-brochure",
                  "ient-ublox-about"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "终端设备",
                    "en": "End devices"
                  },
                  {
                    "zh": "汽车、手机、工业设备等厂商",
                    "en": "Automakers, phone makers, industrial equipment makers and others"
                  },
                  {
                    "zh": "整机与系统",
                    "en": "Finished products and systems"
                  }
                ],
                "cites": [
                  "ient-sia-supply-chain"
                ]
              }
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "这是一张简化地图：现实中环节会相互延伸，例如 IDM 也会外包制造，芯片公司也自研 IP。SIA 也提醒，芯片制造需要数月，材料、设备与零部件来自多层全球供应商，真实供应链远不是一条直线。",
              "en": "This is a simplified map: in practice the stages overlap, with IDMs outsourcing some manufacturing and chip companies developing their own IP. SIA also notes that chip manufacturing takes months and draws materials, equipment and components from multiple layers of global suppliers, so the real supply chain is far from a straight line."
            },
            "cites": [
              "ient-sia-supply-chain"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "Arm 的 IP 授权与按芯片版税模式见其 2025 财年 20-F；Arm 官网与公司年报属同一来源，不构成独立互证。",
          "en": "Arm's IP licensing and per-chip royalty model is documented in its fiscal 2025 Form 20-F; Arm's website and annual report are the same publisher, so they are not independent cross-verification."
        },
        "cites": [
          "ient-arm-20f-2025",
          "ient-arm-about"
        ]
      },
      {
        "text": {
          "zh": "纯代工模式由台积电 2025 年年报说明，IDM 模式由 ST 2024 年年报说明；两者均为公司对自身业务模式的官方描述。",
          "en": "The pure-play foundry model is described in TSMC's 2025 annual report and the IDM model in ST's 2024 annual report; both are companies' official descriptions of their own business models."
        },
        "cites": [
          "ient-tsmc-ar2025",
          "ient-st-ar2024"
        ]
      },
      {
        "text": {
          "zh": "封装测试与模组环节分别由日月光、移远通信与 u-blox 的官方资料支持；供应链的多层与全球化由 SIA 的 2026 年报告支持。",
          "en": "The packaging-and-test and module stages are supported by official materials from ASE, Quectel and u-blox; the multi-tier, global nature of the supply chain is supported by SIA's 2026 report."
        },
        "cites": [
          "ient-ase-about",
          "ient-quectel-brochure",
          "ient-ublox-about",
          "ient-sia-supply-chain"
        ]
      },
      {
        "text": {
          "zh": "表中“主要交付物或收费方式”是对各官方资料的编辑性概括，未给出利润率或价值占比；所列企业为示例，并非完整名单。",
          "en": "The Main deliverable or how value is charged column is an editorial summary of the official sources; no margins or value shares are given, and the companies listed are examples, not an exhaustive list."
        },
        "cites": []
      }
    ],
    "sources": [
      "ient-arm-about",
      "ient-arm-20f-2025",
      "ient-synopsys-about",
      "ient-tsmc-ar2025",
      "ient-st-ar2024",
      "ient-ase-about",
      "ient-quectel-brochure",
      "ient-ublox-about",
      "ient-sia-supply-chain"
    ]
  },
  "industry/mcu-vendors": {
    "id": "mcu-vendors",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "MCU 厂商的版图不是一张排行榜，而是产品宽度、终端市场与软件生态交织成的分工图。ST、NXP、英飞凌、瑞萨、Microchip、TI 等综合型厂商覆盖面广，乐鑫、Nordic、兆易创新等则在无线连接或细分市场切入。",
      "en": "The MCU vendor landscape is not a single league table but a map shaped by product breadth, end markets and software ecosystems. Broad-line vendors such as ST, NXP, Infineon, Renesas, Microchip and TI cover many bases, while Espressif, Nordic and GigaDevice enter through wireless connectivity or specialised segments."
    },
    "sections": [
      {
        "id": "beyond-the-core",
        "title": {
          "zh": "MCU 厂商卖的不只是内核",
          "en": "MCU vendors sell more than a core"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "MCU 把处理器内核、Flash、SRAM、定时器、模拟与通信外设集成到一颗芯片。TI 的 10-K 把嵌入式处理产品称为许多电子设备的“数字大脑”，产品从低成本微控制器一直延伸到电机控制等专用器件。因此厂商竞争的不只是内核：外设组合、功耗、封装、软件工具与生态都在影响选型。",
              "en": "An MCU integrates a processor core, Flash, SRAM, timers and analog and communication peripherals on one chip. TI's Form 10-K calls Embedded Processing products the digital brains of many electronic devices, spanning low-cost microcontrollers to specialised parts for motor control. Vendors therefore compete on more than the core: peripheral mix, power, packaging, software tools and ecosystems all shape the choice."
            },
            "cites": [
              "ient-ti-10k-2024",
              "ient-st-stm32"
            ]
          }
        ]
      },
      {
        "id": "representative-vendors",
        "title": {
          "zh": "代表性厂商：版图的一角",
          "en": "Representative vendors: one corner of the map"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "下表用代表性厂商展示版图的一角，既不是穷尽名单，也不是排名：",
              "en": "The table uses representative vendors to show one corner of the map; it is neither exhaustive nor a ranking:"
            }
          },
          {
            "type": "table",
            "headers": [
              {
                "zh": "厂商",
                "en": "Vendor"
              },
              {
                "zh": "代表性产品线",
                "en": "Representative product lines"
              },
              {
                "zh": "侧重点",
                "en": "Focus"
              }
            ],
            "rows": [
              {
                "cells": [
                  {
                    "zh": "ST（意法半导体）",
                    "en": "ST (STMicroelectronics)"
                  },
                  {
                    "zh": "STM32 系列（Arm Cortex-M）、通用与车规 MCU",
                    "en": "STM32 series (Arm Cortex-M), general-purpose and automotive MCUs"
                  },
                  {
                    "zh": "通用嵌入式、工业与汽车；IDM 模式",
                    "en": "General-purpose embedded, industrial and automotive; IDM model"
                  }
                ],
                "cites": [
                  "ient-st-stm32",
                  "ient-st-20f-2025",
                  "ient-st-ar2024"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "NXP（恩智浦）",
                    "en": "NXP"
                  },
                  {
                    "zh": "MCX、S32K、Kinetis、LPC 等",
                    "en": "MCX, S32K, Kinetis, LPC and others"
                  },
                  {
                    "zh": "汽车、工业与物联网",
                    "en": "Automotive, industrial and IoT"
                  }
                ],
                "cites": [
                  "ient-nxp-ar2024",
                  "ient-nxp-s32k3"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "Infineon（英飞凌）",
                    "en": "Infineon"
                  },
                  {
                    "zh": "AURIX TriCore、汽车与工业 MCU",
                    "en": "AURIX TriCore, automotive and industrial MCUs"
                  },
                  {
                    "zh": "汽车、工业、功率与安全相关应用",
                    "en": "Automotive, industrial, power and security-related applications"
                  }
                ],
                "cites": [
                  "ient-infineon-aurix",
                  "ient-infineon-ar2025"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "Renesas（瑞萨电子）",
                    "en": "Renesas"
                  },
                  {
                    "zh": "RH850、RA、RX、RL78 等",
                    "en": "RH850, RA, RX, RL78 and others"
                  },
                  {
                    "zh": "汽车与工业/物联网",
                    "en": "Automotive and industrial/IoT"
                  }
                ],
                "cites": [
                  "ient-renesas-rh850",
                  "ient-renesas-ar2024"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "Microchip（微芯科技）",
                    "en": "Microchip"
                  },
                  {
                    "zh": "PIC、AVR、SAM、dsPIC 等",
                    "en": "PIC, AVR, SAM, dsPIC and others"
                  },
                  {
                    "zh": "通用与专用 MCU；2025 财年混合信号微控制器及开发系统约占净销售额 51.1%",
                    "en": "General-purpose and specialised MCUs; mixed-signal MCUs and development systems were about 51.1% of fiscal 2025 net sales"
                  }
                ],
                "cites": [
                  "ient-microchip-mcu-brochure",
                  "ient-microchip-10k-2025"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "TI（德州仪器）",
                    "en": "TI (Texas Instruments)"
                  },
                  {
                    "zh": "MSP430、MSPM0 等通用与实时控制 MCU",
                    "en": "MSP430, MSPM0 and other general-purpose and real-time control MCUs"
                  },
                  {
                    "zh": "嵌入式处理与模拟；工业、汽车；强调内部制造",
                    "en": "Embedded processing and analog; industrial and automotive; emphasis on internal manufacturing"
                  }
                ],
                "cites": [
                  "ient-ti-10k-2024",
                  "ient-ti-mcu"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "无线与细分玩家",
                    "en": "Wireless and specialist players"
                  },
                  {
                    "zh": "乐鑫 ESP32（Wi-Fi/蓝牙 SoC）、Nordic nRF52（低功耗蓝牙/多协议 SoC）、兆易创新 GD32 系列 MCU 与专用存储",
                    "en": "Espressif ESP32 (Wi-Fi/Bluetooth SoCs), Nordic nRF52 (low-energy Bluetooth/multiprotocol SoCs), GigaDevice GD32 MCUs and specialty memory"
                  },
                  {
                    "zh": "无线连接、AIoT、利基 MCU；兆易创新为 fabless",
                    "en": "Wireless connectivity, AIoT and niche MCUs; GigaDevice is fabless"
                  }
                ],
                "cites": [
                  "ient-espressif-about",
                  "ient-nordic-nrf52",
                  "ient-gigadevice-news",
                  "ient-gigadevice-hq"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "three-competition-axes",
        "title": {
          "zh": "三条竞争线",
          "en": "Three axes of competition"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "软件与生态：ST 围绕 STM32 提供 STM32CubeMX、STM32CubeIDE 等工具；TI 强调开源 RTOS 参与和开发工具；乐鑫以开源技术和社区为卖点。",
                  "en": "Software and ecosystem: ST surrounds STM32 with tools such as STM32CubeMX and STM32CubeIDE; TI emphasises open-source RTOS involvement and development tools; Espressif highlights open-source technology and community."
                },
                "cites": [
                  "ient-st-stm32",
                  "ient-ti-mcu",
                  "ient-espressif-about"
                ]
              },
              {
                "text": {
                  "zh": "车规与功能安全：NXP S32K3 支持 ISO 26262 ASIL D，面向区域控制器与电池管理；瑞萨 RH850 面向车身与网关；英飞凌 AURIX 是面向汽车应用的 MCU 家族。",
                  "en": "Automotive qualification and functional safety: NXP's S32K3 supports ISO 26262 ASIL D and targets zone controllers and battery management; Renesas RH850 targets body and gateway applications; Infineon AURIX is a family of automotive MCUs."
                },
                "cites": [
                  "ient-nxp-s32k3",
                  "ient-renesas-rh850",
                  "ient-infineon-aurix"
                ]
              },
              {
                "text": {
                  "zh": "商业模式：IDM 与 fabless 并存。ST 以 IDM 模式运营，TI 强调内部制造能力，兆易创新则自称 fabless 供应商；这会影响资本开支、产能安排与供货策略。",
                  "en": "Business model: IDM and fabless models coexist. ST operates as an IDM, TI stresses internal manufacturing capacity and GigaDevice calls itself a fabless supplier; this affects capital spending, capacity planning and supply strategy."
                },
                "cites": [
                  "ient-st-ar2024",
                  "ient-ti-mcu",
                  "ient-gigadevice-hq"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "reading-the-map",
        "title": {
          "zh": "看版图时的提醒",
          "en": "Caveats when reading the map"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "这张版图只能当入口。名单并非穷尽，也不能据此排序；公司总营收不等于 MCU 营收。Microchip 的 2025 财年 10-K 显示，混合信号微控制器及配套开发系统约占其净销售额的 51.1%（截至 2025 年 3 月 31 日的财年），而 TI 更偏重模拟，二者的“MCU 暴露度”不同。份额数据也要看口径：英飞凌在 2026 年年度股东大会上引用 Omdia 数据称其全球 MCU 份额为 21.4%、汽车 MCU 为 32%，这是公司引用，未核验 Omdia 原始报告。",
              "en": "This map is only an entry point. The list is not exhaustive and cannot be used for ranking; a company's total revenue is not its MCU revenue. Microchip's fiscal 2025 Form 10-K shows that mixed-signal microcontrollers and associated development systems were about 51.1% of net sales (fiscal year ended 31 March 2025), while TI leans more towards analog, so their MCU exposure differs. Share figures also depend on definitions: at its 2026 annual general meeting Infineon cited Omdia data putting its global MCU share at 21.4% and automotive MCU share at 32%; this is a company citation and the original Omdia report was not checked."
            },
            "cites": [
              "ient-microchip-10k-2025",
              "ient-ti-10k-2024",
              "ient-infineon-agm2026"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "各厂商的产品线与定位来自各自官方产品页、年报或 10-K；这些是公司自述，不是独立测评或排名。",
          "en": "Each vendor's product lines and positioning come from its own official product pages, annual reports or Form 10-K; these are company self-descriptions, not independent tests or rankings."
        },
        "cites": [
          "ient-st-stm32",
          "ient-nxp-ar2024",
          "ient-infineon-aurix",
          "ient-renesas-rh850",
          "ient-microchip-mcu-brochure",
          "ient-ti-10k-2024",
          "ient-espressif-about",
          "ient-nordic-nrf52",
          "ient-gigadevice-news"
        ]
      },
      {
        "text": {
          "zh": "软件生态、车规安全与 IDM/fabless 三条竞争线由多家官方资料中的具体例子支持；未使用任何未注明日期或出处的市场份额或排名。",
          "en": "The software-ecosystem, automotive-safety and IDM/fabless axes are supported by concrete examples across several official sources; no market share or ranking is used without a date and attribution."
        },
        "cites": [
          "ient-st-stm32",
          "ient-ti-mcu",
          "ient-nxp-s32k3",
          "ient-gigadevice-hq"
        ]
      },
      {
        "text": {
          "zh": "Microchip 的 51.1% 与英飞凌引用的 Omdia 份额均为公司单方披露并已注明日期或场合，未与独立的 Omdia 原报告核对；英飞凌的份额数只作示例，不代表本文的排名判断。",
          "en": "Microchip's 51.1% and the Omdia share figures cited by Infineon are one-sided company disclosures with a stated date or occasion and were not checked against the original independent Omdia report; Infineon's figures are illustrative only and do not represent a ranking judgement here."
        },
        "cites": [
          "ient-microchip-10k-2025",
          "ient-infineon-agm2026"
        ]
      },
      {
        "text": {
          "zh": "无线 SoC 与 MCU 的边界并不绝对：Nordic nRF52 被官方称为 SoC，本文按“无线连接类 MCU/SoC”归入；厂商分类是编辑性归纳。",
          "en": "The boundary between wireless SoCs and MCUs is not absolute: Nordic officially calls the nRF52 an SoC, and this article groups it under wireless-connectivity MCUs/SoCs; the grouping is editorial."
        },
        "cites": [
          "ient-nordic-nrf52"
        ]
      }
    ],
    "sources": [
      "ient-ti-10k-2024",
      "ient-st-stm32",
      "ient-st-20f-2025",
      "ient-st-ar2024",
      "ient-nxp-ar2024",
      "ient-nxp-s32k3",
      "ient-infineon-aurix",
      "ient-infineon-ar2025",
      "ient-infineon-agm2026",
      "ient-renesas-rh850",
      "ient-renesas-ar2024",
      "ient-microchip-mcu-brochure",
      "ient-microchip-10k-2025",
      "ient-ti-mcu",
      "ient-espressif-about",
      "ient-nordic-nrf52",
      "ient-gigadevice-news",
      "ient-gigadevice-hq"
    ]
  },
  "industry/soc-vendors": {
    "id": "soc-vendors",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "SoC 把 CPU、GPU、NPU、显示、图像与通信等功能集成到一颗芯片上。移动 SoC 比拼每瓦性能与制程，边缘 SoC 强调 AI 推理与长期供货，汽车 SoC 还要满足功能安全与车规要求。三类市场的玩家与竞争逻辑并不相同。",
      "en": "An SoC integrates CPU, GPU, NPU, display, imaging and communication functions on one chip. Mobile SoCs compete on performance per watt and process technology, edge SoCs emphasise AI inference and long-term supply, and automotive SoCs must also meet functional-safety and automotive requirements. The players and competitive logic differ across the three markets."
    },
    "sections": [
      {
        "id": "what-is-an-soc",
        "title": {
          "zh": "SoC 不只是更快的 MCU",
          "en": "An SoC is more than a faster MCU"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "SoC（System on Chip）不是一个更快的 MCU。按三星对 Exynos 的说明，手机处理器之所以被称为 SoC，是因为它把 CPU、GPU、图像信号处理器（ISP）、神经网络处理器（NPU）等集成在同一芯片上。高通 2025 财年 10-K 则说明，其 QCT 业务主要销售骁龙（Snapdragon）和龙翼（Dragonwing）平台，包括处理器与调制解调器，服务手机、物联网与汽车等市场。",
              "en": "A system on chip (SoC) is not simply a faster MCU. As Samsung explains for Exynos, a mobile processor is called an SoC because it integrates a CPU, GPU, image signal processor (ISP), neural processing unit (NPU) and more on one chip. Qualcomm's fiscal 2025 Form 10-K says its QCT business mainly sells Snapdragon and Dragonwing platforms, including processors and modems, for handsets, IoT and automotive markets."
            },
            "cites": [
              "ient-samsung-exynos",
              "ient-qualcomm-10k-2025"
            ]
          }
        ]
      },
      {
        "id": "mobile",
        "title": {
          "zh": "移动 SoC：外售平台与自研芯片并存",
          "en": "Mobile SoCs: merchant platforms alongside in-house chips"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "手机 SoC 有两类玩家。一类是向外销售平台的厂商：高通以骁龙平台供应手机厂商，联发科以 Dimensity（天玑）系列竞争；其 2025 年年报称，天玑 9500 采用 3nm 工艺并集成全大核 CPU、GPU 与 NPU，智能边缘平台业务也在增长。另一类是为自家产品设计芯片的终端厂商：苹果 2024 年发布的 M4 Pro 与 M4 Max 采用第二代 3nm 工艺，用于 Mac；三星则提供自有的 Exynos 系列。",
              "en": "Mobile SoCs involve two kinds of players. One group sells platforms to others: Qualcomm supplies Snapdragon to phone makers and MediaTek competes with its Dimensity series; MediaTek's 2025 annual report says the Dimensity 9500 uses a 3nm process with an all-big-core CPU, GPU and NPU, and that its Smart Edge Platforms business grew. The other group designs chips for its own products: Apple's M4 Pro and M4 Max, launched in October 2024, use second-generation 3nm technology in Macs, and Samsung offers its own Exynos series."
            },
            "cites": [
              "ient-qualcomm-10k-2025",
              "ient-mediatek-ar2025",
              "ient-apple-m4-newsroom",
              "ient-samsung-exynos"
            ]
          }
        ]
      },
      {
        "id": "edge",
        "title": {
          "zh": "边缘 SoC：把 AI 推理放到现场",
          "en": "Edge SoCs: AI inference at the site"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "边缘设备（机器人、工业相机、医疗设备、智能网关等）需要低延迟的本地 AI 推理。英伟达 Jetson 提供由 JetPack SDK 支持的紧凑型边缘 AI 计算平台，覆盖 Orin、Thor 等模块；恩智浦 i.MX 95 面向工业、医疗、车载边缘与网络设备，集成 eIQ Neutron NPU，并支持 IEC 61508 与 ISO 26262 功能安全；瑞芯微则把 RK3588 用于工业与 AIoT 方案。",
              "en": "Edge devices such as robots, industrial cameras, medical equipment and smart gateways need low-latency local AI inference. NVIDIA Jetson offers compact edge-AI computers supported by the JetPack SDK, with modules including Orin and Thor; NXP's i.MX 95 targets industrial, medical, automotive-edge and network equipment, integrates an eIQ Neutron NPU and supports IEC 61508 and ISO 26262 functional safety; Rockchip uses the RK3588 in industrial and AIoT solutions."
            },
            "cites": [
              "ient-nvidia-jetson",
              "ient-nxp-imx95",
              "ient-rockchip-news"
            ]
          }
        ]
      },
      {
        "id": "automotive",
        "title": {
          "zh": "汽车 SoC：座舱、驾驶与安全",
          "en": "Automotive SoCs: cockpit, driving and safety"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "汽车 SoC 按用途可分为座舱、ADAS/自动驾驶、网关与区域控制等。英伟达 DRIVE Hyperion 平台在一张计算板上搭载两颗 DRIVE AGX Thor SoC，面向 L2+ 到完全自动驾驶，并强调 ASIL-D 合规与冗余设计。高通骁龙数字底盘提供 SoC、软件、工具与连接服务，其中 Snapdragon Ride 面向 ADAS；Mobileye 的 EyeQ 系列覆盖 ADAS 到全自动驾驶；瑞萨 R-Car V4H 用于 ADAS/自动驾驶中央处理；恩智浦 S32 系列则包括面向网关、域控制器与区域处理器的 S32G，以及车规 MCU S32K。",
              "en": "Automotive SoCs fall into cockpit, ADAS/autonomous driving, gateway and zone-control uses. NVIDIA's DRIVE Hyperion platform carries two DRIVE AGX Thor SoCs on one compute board, targets Level 2+ to fully autonomous driving and stresses ASIL-D compliance and redundancy. Qualcomm's Snapdragon Digital Chassis provides SoCs, software, tools and connectivity services, with Snapdragon Ride for ADAS; Mobileye's EyeQ family spans ADAS to full autonomy; Renesas R-Car V4H addresses central ADAS/autonomous-driving processing; NXP's S32 family includes S32G for gateways, domain controllers and zone processors and the S32K automotive MCUs."
            },
            "cites": [
              "ient-nvidia-invehicle",
              "ient-qualcomm-ride",
              "ient-mobileye-eyeq",
              "ient-renesas-rcar-v4h",
              "ient-nxp-s32g2",
              "ient-nxp-s32k3"
            ]
          }
        ]
      },
      {
        "id": "how-vendors-compete",
        "title": {
          "zh": "看 SoC 厂商，别只比制程和核数",
          "en": "Look beyond process node and core count"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "因此看 SoC 厂商不能只比制程、核数与峰值算力。移动市场重制程节奏、基带与能效；边缘市场重工具链、模型迁移、功耗与长期供货；汽车市场重功能安全、信息安全、车规认证与生命周期。上述公司只是各细分市场的代表，并非完整排名。",
              "en": "SoC vendors therefore cannot be compared on process node, core count and peak compute alone. Mobile rewards process cadence, cellular modem and energy efficiency; edge rewards toolchains, model portability, power and long-term supply; automotive rewards functional safety, cybersecurity, automotive qualification and lifecycle. The companies above are representatives of each segment, not a complete ranking."
            },
            "cites": []
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "移动 SoC 的“外售平台”与“自研芯片”两类模式分别由高通 10-K、联发科 2025 年年报、苹果新闻稿与三星官方 Exynos 页面支持；制程与产品定位是厂商自述，未独立复测。",
          "en": "The two mobile models, merchant platforms and in-house chips, are supported by Qualcomm's Form 10-K, MediaTek's 2025 annual report, Apple's press release and Samsung's official Exynos page; process and positioning claims are vendor statements and were not independently benchmarked."
        },
        "cites": [
          "ient-qualcomm-10k-2025",
          "ient-mediatek-ar2025",
          "ient-apple-m4-newsroom",
          "ient-samsung-exynos"
        ]
      },
      {
        "text": {
          "zh": "边缘与汽车产品的功能描述来自各家官方产品页或白皮书（NVIDIA、NXP、Rockchip、Qualcomm、Mobileye、Renesas）；未引用 TOPS、市场份额或营收数字，以免把厂商宣传当作独立测评。",
          "en": "Functional descriptions of the edge and automotive products come from each vendor's official pages or whitepapers (NVIDIA, NXP, Rockchip, Qualcomm, Mobileye, Renesas); no TOPS, market-share or revenue figures are cited, so vendor marketing is not presented as independent benchmarking."
        },
        "cites": [
          "ient-nvidia-jetson",
          "ient-nxp-imx95",
          "ient-rockchip-news",
          "ient-nvidia-invehicle",
          "ient-qualcomm-ride",
          "ient-mobileye-eyeq",
          "ient-renesas-rcar-v4h",
          "ient-nxp-s32g2",
          "ient-nxp-s32k3"
        ]
      },
      {
        "text": {
          "zh": "“看 SoC 不只看制程和算力”的竞争维度是编辑性归纳，并非来自某一来源的事实主张；各厂商产品只是代表，未做穷尽列举。",
          "en": "The competitive dimensions beyond process node and compute are an editorial synthesis, not a factual claim from a single source; the products named are examples, not an exhaustive list."
        },
        "cites": []
      }
    ],
    "sources": [
      "ient-samsung-exynos",
      "ient-qualcomm-10k-2025",
      "ient-mediatek-ar2025",
      "ient-apple-m4-newsroom",
      "ient-nvidia-jetson",
      "ient-nxp-imx95",
      "ient-rockchip-news",
      "ient-nvidia-invehicle",
      "ient-qualcomm-ride",
      "ient-mobileye-eyeq",
      "ient-renesas-rcar-v4h",
      "ient-nxp-s32g2",
      "ient-nxp-s32k3"
    ]
  },
  "industry/tier1-oem": {
    "id": "tier1-oem",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 4,
    "summary": {
      "zh": "汽车并非由一家公司独立造出。OEM（整车厂）定义车型、品牌与电子电气架构，Tier 1（一级供应商）把芯片、软件与机械部件集成为系统。随着软件定义汽车，二者边界正在移动。",
      "en": "A car is not built by one company alone. OEMs define vehicle models, brands and the electrical/electronic architecture, while Tier 1 suppliers integrate chips, software and mechanical parts into systems. As software-defined vehicles spread, the boundary between them is shifting."
    },
    "sections": [
      {
        "id": "who-does-what",
        "title": {
          "zh": "整车厂定义产品，Tier 1 交付系统",
          "en": "OEMs define the product; Tier 1s deliver systems"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "通用汽车 2024 年 10-K 开篇称，公司设计、制造并销售卡车、跨界车、轿车和汽车零部件，并提供软件服务与订阅。Tier 1 则向整车厂交付系统级部件：电装（DENSO）自称受信赖的一级汽车供应商，产品包括热管理、动力总成、出行、电气化与电子系统；采埃孚（ZF）为乘用车、商用车和工业企业提供驱动、电动化、底盘与被动安全系统。",
              "en": "General Motors' 2024 Form 10-K opens by saying it designs, builds and sells trucks, crossovers, cars and automotive parts and provides software-enabled services and subscriptions. Tier 1 suppliers deliver system-level components to OEMs: DENSO describes itself as a trusted Tier 1 automotive supplier of thermal, powertrain, mobility, electrification and electronic systems, while ZF supplies driveline, electrification, chassis and passive-safety systems to passenger-car, commercial-vehicle and industrial customers."
            },
            "cites": [
              "ient-gm-10k-2024",
              "ient-denso-profile",
              "ient-zf-quickfacts"
            ]
          },
          {
            "type": "paragraph",
            "text": {
              "zh": "整车厂内部由采购组织选择、认证并管理供应商；大众集团 2024 年年报的采购章节即描述了其采购组织与供应链管理。",
              "en": "Inside the OEM, a procurement organisation selects, qualifies and manages suppliers; the procurement chapter of Volkswagen Group's 2024 annual report describes its procurement organisation and supply-chain management."
            },
            "cites": [
              "ient-vw-ar2024"
            ]
          }
        ]
      },
      {
        "id": "integration",
        "title": {
          "zh": "Tier 1 卖的是集成与验证",
          "en": "Tier 1 suppliers sell integration and validation"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "一级供应商的价值不只是零件，而是把传感器、芯片、执行器、软件和机械结构集成为制动、转向、座舱或 ADAS 等系统，并完成车规验证与批量供货。博世把 Mobility 业务的能力组织为能源、ADAS、运动、软件、服务与计算等方向；大陆集团原汽车事业部于 2025 年 9 月 18 日以 AUMOVIO SE 独立上市，官方强调其软件专长。",
              "en": "A Tier 1 supplier's value is not just parts but integrating sensors, chips, actuators, software and mechanical structures into systems such as braking, steering, cockpit or ADAS, then handling automotive validation and volume supply. Bosch organises its Mobility capabilities around Energy, ADAS, Motion, Software, Service and Compute; Continental's former Automotive group sector became an independent listed company, AUMOVIO SE, on 18 September 2025, with official emphasis on software expertise."
            },
            "cites": [
              "ient-bosch-mobility",
              "ient-continental-aumovio"
            ]
          }
        ]
      },
      {
        "id": "varied-roles",
        "title": {
          "zh": "同为 Tier 1，角色差异很大",
          "en": "Tier 1 roles vary widely"
        },
        "blocks": [
          {
            "type": "table",
            "headers": [
              {
                "zh": "类型",
                "en": "Type"
              },
              {
                "zh": "代表",
                "en": "Examples"
              },
              {
                "zh": "说明",
                "en": "What they do"
              }
            ],
            "rows": [
              {
                "cells": [
                  {
                    "zh": "大型系统供应商",
                    "en": "Large system suppliers"
                  },
                  {
                    "zh": "博世、采埃孚、电装、麦格纳等",
                    "en": "Bosch, ZF, DENSO, Magna and others"
                  },
                  {
                    "zh": "覆盖动力、底盘、热管理、电子或 ADAS 等多条产品线",
                    "en": "Cover several product lines such as powertrain, chassis, thermal management, electronics or ADAS"
                  }
                ],
                "cites": [
                  "ient-bosch-mobility",
                  "ient-zf-quickfacts",
                  "ient-denso-profile",
                  "ient-magna-about"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "合同制造商",
                    "en": "Contract manufacturer"
                  },
                  {
                    "zh": "麦格纳旗下的 Magna Steyr",
                    "en": "Magna Steyr, part of Magna"
                  },
                  {
                    "zh": "还提供整车工程与整车生产，同一条线可生产燃油、插混与纯电车型",
                    "en": "Also offers complete vehicle engineering and production; one line can build conventional, plug-in hybrid and all-electric vehicles"
                  }
                ],
                "cites": [
                  "ient-magna-steyr"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "软件与电子延伸",
                    "en": "Software and electronics expansion"
                  },
                  {
                    "zh": "AUMOVIO 等",
                    "en": "AUMOVIO and others"
                  },
                  {
                    "zh": "从硬件向软件与服务延伸，聚焦软件定义汽车",
                    "en": "Moving from hardware into software and services for software-defined vehicles"
                  }
                ],
                "cites": [
                  "ient-continental-aumovio",
                  "ient-bosch-mobility"
                ]
              },
              {
                "cells": [
                  {
                    "zh": "整车厂自研",
                    "en": "In-house by OEMs"
                  },
                  {
                    "zh": "特斯拉、通用",
                    "en": "Tesla, General Motors"
                  },
                  {
                    "zh": "特斯拉强调垂直整合，自行设计、开发、制造与销售；通用也自行设计制造整车和部分零部件",
                    "en": "Tesla stresses vertical integration and designs, develops, manufactures and sells its vehicles; GM also designs and builds vehicles and some parts"
                  }
                ],
                "cites": [
                  "ient-tesla-10k-2024",
                  "ient-gm-10k-2024"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "moving-boundary",
        "title": {
          "zh": "边界正在移动",
          "en": "The boundary is moving"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "软件定义汽车正在改写分工。麦肯锡的分析指出，软件公司等数字技术企业可能从目前的二、三级供应商升为整车厂的一级供应商，而传统汽车电子 Tier 1 也在进入软件与功能领域；这要求双方重新界定谁开发、谁供应、谁部署整车功能。整车厂也可能选择更多自研：特斯拉 2024 年 10-K 强调其垂直整合的业务模式。因此，Tier 1 名单不是固定的。",
              "en": "Software-defined vehicles are rewriting the division of labour. McKinsey argues that digital-technology firms such as software companies may rise from tier-2/3 suppliers to become Tier 1 suppliers to automakers, while traditional automotive-electronics Tier 1s are moving into software and functions; The two sides must therefore redefine who develops, supplies and deploys vehicle functions. OEMs may also bring more work in-house: Tesla's 2024 Form 10-K stresses its vertically integrated business model. The Tier 1 list is therefore not fixed."
            },
            "cites": [
              "ient-mckinsey-sdv",
              "ient-tesla-10k-2024"
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "OEM 与 Tier 1 的角色描述来自通用汽车 10-K、电装、采埃孚等官方资料；“Tier 1”称谓来自电装官网自述。博世 Mobility 是业务部门，本文未把它当作 Tier 1 排名。",
          "en": "Roles are described from GM's Form 10-K and official DENSO and ZF materials; the Tier 1 label comes from DENSO's own website. Bosch Mobility is a business sector and is not presented as a Tier 1 ranking."
        },
        "cites": [
          "ient-gm-10k-2024",
          "ient-denso-profile",
          "ient-zf-quickfacts",
          "ient-bosch-mobility"
        ]
      },
      {
        "text": {
          "zh": "麦格纳的整车合同制造、AUMOVIO 的分拆、大众的采购组织与特斯拉的垂直整合均来自公司官方资料；AUMOVIO 的分拆日期为 2025 年 9 月 18 日。",
          "en": "Magna's complete-vehicle contract manufacturing, the AUMOVIO spin-off, Volkswagen's procurement organisation and Tesla's vertical integration are all taken from company official materials; the AUMOVIO spin-off date is 18 September 2025."
        },
        "cites": [
          "ient-magna-steyr",
          "ient-continental-aumovio",
          "ient-vw-ar2024",
          "ient-tesla-10k-2024"
        ]
      },
      {
        "text": {
          "zh": "关于软件公司升级为一级供应商、Tier 1 进入软件领域的判断来自麦肯锡的一篇分析（B 级来源），属于咨询机构观点且具有前瞻性，本文未把它当作已量化的既成事实。",
          "en": "The claim that software firms may rise to Tier 1 and that Tier 1s are entering software comes from a McKinsey analysis (kind B). It is a consultancy's forward-looking view and is not presented here as a quantified established fact."
        },
        "cites": [
          "ient-mckinsey-sdv"
        ]
      },
      {
        "text": {
          "zh": "文中未使用销量、份额或营收排名；所列 Tier 1 与 OEM 均为示例。“大型系统供应商”等分类是编辑性归纳，不同车企的垂直整合程度与供应商策略差异很大。",
          "en": "No sales, share or revenue ranking is used; the Tier 1s and OEMs named are examples. Categories such as large system suppliers are editorial, and OEMs differ widely in vertical integration and supplier strategy."
        },
        "cites": []
      }
    ],
    "sources": [
      "ient-gm-10k-2024",
      "ient-denso-profile",
      "ient-zf-quickfacts",
      "ient-vw-ar2024",
      "ient-bosch-mobility",
      "ient-continental-aumovio",
      "ient-magna-about",
      "ient-magna-steyr",
      "ient-tesla-10k-2024",
      "ient-mckinsey-sdv"
    ]
  },
  "industry/business-reading": {
    "id": "business-reading",
    "verifiedAt": "2026-12-17",
    "readingMinutes": 5,
    "summary": {
      "zh": "读一家芯片公司，可以从四个问题入手：它卖什么、卖给谁、怎么赚钱、钱花在哪里。先用产品线和终端市场理解业务，再用分部、毛利、研发、存货与现金流验证。以下是方法建议，不构成投资建议。",
      "en": "Reading a chip company starts with four questions: what does it sell, to whom, how does it make money, and where does the money go? Begin with product lines and end markets to understand the business, then test the story against segments, gross margin, R&D, inventory and cash flow. What follows is practical method, not investment advice."
    },
    "sections": [
      {
        "id": "start-with-the-business",
        "title": {
          "zh": "先读业务，不急着看数字",
          "en": "Start with the business, not the numbers"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "SEC 的投资者指南建议从 10-K 的 Business 一节开始，那里描述公司的主要产品与服务；随后再看风险因素、MD&A 与财务报表。对芯片公司，先画两张图：产品线（MCU、模拟、射频、功率等）和终端市场（汽车、工业、消费、通信等）。TI 的 10-K 把嵌入式处理产品称为许多电子设备的“数字大脑”，产品从低成本 MCU 到专用电机控制器件都有。",
              "en": "The SEC's investor guide suggests starting with the Business section of a Form 10-K, which describes the company's main products and services, then moving on to risk factors, MD&A and the financial statements. For a chip company, draw two maps first: product lines (MCU, analog, RF, power and so on) and end markets (automotive, industrial, consumer, communications and so on). TI's Form 10-K calls its Embedded Processing products the digital brains of many electronic devices, from low-cost MCUs to specialised motor-control parts."
            },
            "cites": [
              "ient-investor-10k",
              "ient-ti-10k-2024"
            ]
          }
        ]
      },
      {
        "id": "segments-are-lenses",
        "title": {
          "zh": "分部口径是透镜，不是统一分类",
          "en": "Segments are lenses, not a common classification"
        },
        "blocks": [
          {
            "type": "paragraph",
            "text": {
              "zh": "同一行业，各家分部口径并不相同。TI 主要按产品分为模拟与嵌入式处理两个分部；NXP 按终端市场分为汽车、工业与物联网、移动、通信基础设施及其他；英飞凌按汽车、绿色工业电源、电源与传感器、互联安全四个分部披露；ST 则在两个产品组下设 AM&S、P&D、EMP、RF&OC 四个报告分部。瑞萨还同时按业务分部和 MCU、SoC 等产品线展示收入。比较之前先确认口径：不同定义的“汽车收入”或“MCU 收入”不能直接横比。",
              "en": "Within one industry, companies do not use the same segment definitions. TI reports mainly by product, with Analog and Embedded Processing; NXP reports by end market: Automotive, Industrial & IoT, Mobile, and Communication Infrastructure & Other; Infineon reports four segments: Automotive, Green Industrial Power, Power & Sensor Systems and Connected Secure Systems; ST reports four segments under two product groups: AM&S, P&D, EMP and RF&OC. Renesas presents revenue both by business segment and by product line such as MCU and SoC. Check definitions before comparing: automotive revenue or MCU revenue defined differently cannot be compared directly."
            },
            "cites": [
              "ient-ti-10k-2024",
              "ient-nxp-ar2024",
              "ient-infineon-ar2025",
              "ient-st-20f-2025",
              "ient-renesas-bsr2024"
            ]
          }
        ]
      },
      {
        "id": "follow-the-money",
        "title": {
          "zh": "用数字追问商业模式",
          "en": "Use numbers to interrogate the business model"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "把收入拆成产品、终端和地区三条线，看增长来自哪里，再对照管理层的叙述。",
                  "en": "Split revenue by product, end market and region, see where growth comes from, and check it against management's narrative."
                },
                "cites": [
                  "ient-investor-10k"
                ]
              },
              {
                "text": {
                  "zh": "利润要看毛利率、研发费用率和资本开支。Fabless 与 IDM 的资产结构不同：ST 以 IDM 模式自有制造，兆易创新则自称 fabless，不能只比净利润率。",
                  "en": "For profit, look at gross margin, R&D intensity and capital expenditure. Fabless and IDM firms have different asset structures: ST manufactures in-house as an IDM while GigaDevice calls itself fabless, so net margin alone is a poor comparison."
                },
                "cites": [
                  "ient-st-ar2024",
                  "ient-gigadevice-hq"
                ]
              },
              {
                "text": {
                  "zh": "周期与风险要看存货、应收账款、客户集中度和供应链披露；这些信息通常分散在 MD&A、报表附注和风险因素中。",
                  "en": "For cycle and risk, look at inventory, receivables, customer concentration and supply-chain disclosure; this information is usually spread across MD&A, notes to the financial statements and risk factors."
                },
                "cites": [
                  "ient-investor-10k"
                ]
              }
            ]
          }
        ]
      },
      {
        "id": "pitfalls",
        "title": {
          "zh": "四个容易误读的地方",
          "en": "Four easy misreadings"
        },
        "blocks": [
          {
            "type": "bullets",
            "items": [
              {
                "text": {
                  "zh": "非 GAAP（调整后）指标：先看它与 GAAP 指标的调节表与调整项目；SEC 的财务报告手册说明了这类指标的使用要求。",
                  "en": "Non-GAAP (adjusted) measures: first read the reconciliation to the most comparable GAAP measure and identify what is adjusted. The SEC's financial reporting manual sets out the requirements for using such measures."
                },
                "cites": [
                  "ient-sec-frm-topic8"
                ]
              },
              {
                "text": {
                  "zh": "财年与币种不同：TI、NXP、ST 的财年截止 12 月 31 日，英飞凌 9 月 30 日，Microchip 3 月 31 日；比较时须对齐期间与币种。",
                  "en": "Fiscal years and currencies differ: TI, NXP and ST end their fiscal years on 31 December, Infineon on 30 September and Microchip on 31 March; align periods and currencies before comparing year-on-year changes."
                },
                "cites": [
                  "ient-ti-10k-2024",
                  "ient-nxp-ar2024",
                  "ient-st-20f-2025",
                  "ient-infineon-ar2025",
                  "ient-microchip-10k-2025"
                ]
              },
              {
                "text": {
                  "zh": "把产品线占比当作公司对某市场的暴露度，而非市场份额。Microchip 的 2025 财年 10-K 显示，混合信号微控制器及配套开发系统约占净销售额的 51.1%（截至 2025 年 3 月 31 日）。",
                  "en": "Treat product-line shares as the company's exposure to a market, not as market share. Microchip's fiscal 2025 Form 10-K shows that mixed-signal microcontrollers and associated development systems were about 51.1% of its net sales (fiscal year ended 31 March 2025)."
                },
                "cites": [
                  "ient-microchip-10k-2025"
                ]
              },
              {
                "text": {
                  "zh": "第三方份额数据要看年份与口径：英飞凌在 2026 年股东大会上引用 Omdia 数据称其全球 MCU 份额 21.4%、汽车 MCU 份额 32%；这是公司引用，使用前应查原始报告确认口径。",
                  "en": "For third-party share data, check the year and definitions: at its 2026 annual general meeting Infineon cited Omdia data putting its global MCU share at 21.4% and automotive MCU share at 32%. This is a company citation; go back to the original report to confirm scope before using it."
                },
                "cites": [
                  "ient-infineon-agm2026"
                ]
              }
            ]
          }
        ]
      }
    ],
    "verification": [
      {
        "text": {
          "zh": "“先看 Business、风险因素、MD&A 与财务报表”的阅读路径来自 SEC Investor.gov 的 How to Read a 10-K 指南，属于官方投资者教育材料。",
          "en": "The reading path of starting with Business, then risk factors, MD&A and the financial statements comes from the SEC Investor.gov guide How to Read a 10-K, an official investor-education resource."
        },
        "cites": [
          "ient-investor-10k"
        ]
      },
      {
        "text": {
          "zh": "各家分部名称与划分来自其 2024 或 2025 年报/10-K：TI 按产品、NXP 按终端市场、英飞凌与 ST 各按四个分部；瑞萨同时给出业务分部与 MCU/SoC 等产品线结构。多份独立文件共同说明“分部口径因公司而异”。",
          "en": "Segment names and structures come from each company's 2024 or 2025 annual report or Form 10-K: TI by product, NXP by end market, and both Infineon and ST by four segments; Renesas presents both business segments and product lines such as MCU and SoC. Several independent filings together show that segment definitions differ by company."
        },
        "cites": [
          "ient-ti-10k-2024",
          "ient-nxp-ar2024",
          "ient-infineon-ar2025",
          "ient-st-20f-2025",
          "ient-renesas-bsr2024"
        ]
      },
      {
        "text": {
          "zh": "把存货、应收账款、客户集中度与供应链披露作为周期和风险的观察项，是编辑性分析框架，并非 SEC 指南的原文；本文未给出任何投资建议或买卖判断。",
          "en": "Using inventory, receivables, customer concentration and supply-chain disclosure as cycle and risk indicators is an editorial analytical framework, not wording from the SEC guide; this article gives no investment advice or buy/sell judgement."
        },
        "cites": []
      },
      {
        "text": {
          "zh": "Microchip 的 51.1% 与英飞凌引用的 Omdia 份额均为公司单方披露：前者出自 2025 财年 10-K（截至 2025 年 3 月 31 日），后者出自 2026 年股东大会讲话；未与 Omdia 原报告核对，也不构成排名。",
          "en": "Microchip's 51.1% and the Omdia share cited by Infineon are one-sided company disclosures: the former in the fiscal 2025 Form 10-K (year ended 31 March 2025), the latter in the 2026 annual general meeting speech. Neither was checked against the original Omdia report, and neither is a ranking."
        },
        "cites": [
          "ient-microchip-10k-2025",
          "ient-infineon-agm2026"
        ]
      },
      {
        "text": {
          "zh": "非 GAAP 指标的使用要求参考 SEC 财务报告手册 Topic 8；财年截止日由各公司 filing 的封面与年度期间确认；币种差异为各公司财报以美元或欧元等报告的事实。",
          "en": "Requirements for non-GAAP measures are taken from SEC Financial Reporting Manual Topic 8; fiscal-year end dates follow the cover and period of each company's filing, and currency differences reflect companies reporting in US dollars, euros and other currencies."
        },
        "cites": [
          "ient-sec-frm-topic8",
          "ient-ti-10k-2024",
          "ient-nxp-ar2024",
          "ient-infineon-ar2025",
          "ient-microchip-10k-2025",
          "ient-st-20f-2025"
        ]
      }
    ],
    "sources": [
      "ient-investor-10k",
      "ient-ti-10k-2024",
      "ient-nxp-ar2024",
      "ient-infineon-ar2025",
      "ient-st-20f-2025",
      "ient-renesas-bsr2024",
      "ient-st-ar2024",
      "ient-gigadevice-hq",
      "ient-microchip-10k-2025",
      "ient-infineon-agm2026",
      "ient-sec-frm-topic8"
    ]
  }
})
    // __EXTRA_CONTENT_END__

    const PUBLISHED_ENTRIES = Object.entries(ENTRIES).map(([key, article]) => {
      const [categoryId, topicId] = key.split('/')
      const category = CATEGORY_BY_ID.get(categoryId)
      const topic = category?.topics.find(item => item.id === topicId)
      return { key, article, categoryId, topicId, category, topic }
    }).filter(item => item.category !== undefined && item.topic !== undefined)
    const PUBLISHED_COUNT = PUBLISHED_ENTRIES.length
    const INDUSTRY_SOURCES = {}
    const INDUSTRY_COMPANIES = {}
    const INDUSTRY_META = {}
    const RADAR_SOURCES = {}
    const RADAR_BRIEFS = []
    const RADAR_META = {}
    // __EXTRA_RESEARCH_BEGIN__
    Object.assign(INDUSTRY_SOURCES, {
  "ind-arm-about": {
    "title": {
      "zh": "Arm 公司概览",
      "en": "About Arm"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://www.arm.com/company",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官网公司概览：介绍其作为计算平台与软件生态提供商的定位、技术布局和市场。",
      "en": "Arm's corporate overview page: its positioning as a compute-platform and software-ecosystem provider, technology portfolio and markets."
    }
  },
  "ind-arm-products": {
    "title": {
      "zh": "Arm 产品总览",
      "en": "Arm Products"
    },
    "publisher": {
      "zh": "Arm",
      "en": "Arm"
    },
    "url": "https://www.arm.com/products",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Arm 官方产品页：列出 Cortex-A/R/M、Neoverse、Mali、Ethos 以及计算子系统、系统 IP、安全 IP 和开发工具。",
      "en": "Arm's official products page: lists Cortex-A/R/M, Neoverse, Mali and Ethos families, plus compute subsystems, system IP, security IP and development tools."
    }
  },
  "ind-synopsys-about": {
    "title": {
      "zh": "关于我们 | Synopsys",
      "en": "About Us | Synopsys"
    },
    "publisher": {
      "zh": "新思科技（Synopsys）",
      "en": "Synopsys, Inc."
    },
    "url": "https://www.synopsys.com/company.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "新思科技官网公司介绍页，说明其 EDA、硅 IP 与系统设计业务以及与 Ansys 的整合。",
      "en": "Synopsys corporate overview page covering its EDA, silicon IP and systems design business and the integration of Ansys."
    }
  },
  "ind-synopsys-products": {
    "title": {
      "zh": "Synopsys 产品组合",
      "en": "Synopsys Products"
    },
    "publisher": {
      "zh": "新思科技（Synopsys）",
      "en": "Synopsys, Inc."
    },
    "url": "https://www.synopsys.com/products.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "新思科技官方产品页：产品导航列出 Fusion Compiler、PrimeTime、VCS、ZeBu、HAPS、DesignWare IP 等。",
      "en": "Synopsys official products page: its product navigation lists Fusion Compiler, PrimeTime, VCS, ZeBu, HAPS, DesignWare IP and more."
    }
  },
  "ind-tsmc-profile": {
    "title": {
      "zh": "公司概况 - 台积电投资者关系",
      "en": "Fundamentals - TSMC Investor Relations"
    },
    "publisher": {
      "zh": "台积电",
      "en": "TSMC"
    },
    "url": "https://investor.tsmc.com/english/fundamentals",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "台积电投资者关系网站的公司概况：介绍其纯晶圆代工模式与公司基本信息。",
      "en": "TSMC Investor Relations company profile: describes its pure-play foundry business model and basic company information."
    }
  },
  "ind-tsmc-annual2025": {
    "title": {
      "zh": "台积电 2025 年年报第 5 章：运营亮点",
      "en": "TSMC 2025 Annual Report, Chapter 5: Operational Highlights"
    },
    "publisher": {
      "zh": "台积电",
      "en": "TSMC"
    },
    "url": "https://investor.tsmc.com/static/annualReports/2025/english/pdf/2025_tsmc_ar_e_ch5.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "台积电 2025 年年报第 5 章：介绍逻辑制程（含 2nm N2 纳米片工艺）、特色工艺与 3DFabric 先进封装。",
      "en": "Chapter 5 of TSMC's 2025 annual report: covers logic technology including the 2nm N2 nanosheet process, specialty technology and 3DFabric advanced packaging."
    }
  },
  "ind-st-who-we-are": {
    "title": {
      "zh": "我们是谁：我们的故事、愿景与价值观",
      "en": "Who we are: Our story, vision & values"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/content/st_com/en/about/who-we-are.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "意法半导体官网公司介绍页：公司故事、愿景、价值观及业务概览。",
      "en": "STMicroelectronics corporate page: company story, vision, values and business overview."
    }
  },
  "ind-st-presentation": {
    "title": {
      "zh": "STMicroelectronics 公司介绍",
      "en": "STMicroelectronics Company Presentation"
    },
    "publisher": {
      "zh": "意法半导体",
      "en": "STMicroelectronics"
    },
    "url": "https://www.st.com/content/dam/aboutus/who-we-are/pdf/st-company-presentation-en.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "意法半导体官方公司介绍材料：终端市场、STM32 微控制器与微处理器、STM32Cube 生态及功率、模拟、传感器等产品组合。",
      "en": "STMicroelectronics official company presentation: end markets, STM32 microcontrollers and microprocessors, the STM32Cube ecosystem, and power, analog and sensor product portfolios."
    }
  },
  "ind-ti-about": {
    "title": {
      "zh": "关于 TI",
      "en": "About TI"
    },
    "publisher": {
      "zh": "德州仪器",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/en-us/about-ti",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "德州仪器官网关于页面：公司定位为模拟与嵌入式半导体设计制造商，并给出公司历史与产品概览。",
      "en": "TI's official About page: positions the company as a designer and manufacturer of analog and embedded semiconductors, with company history and product overview."
    }
  },
  "ind-ti-embedded": {
    "title": {
      "zh": "嵌入式半导体 | TI.com",
      "en": "Embedded semiconductors | TI.com"
    },
    "publisher": {
      "zh": "德州仪器",
      "en": "Texas Instruments"
    },
    "url": "https://www.ti.com/en-us/about-ti/embedded-semiconductors",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "德州仪器嵌入式产品概览：微控制器、微处理器与 DSP、无线连接、mmWave 雷达传感器及 CCStudio 开发工具。",
      "en": "TI embedded portfolio overview: microcontrollers, microprocessors and DSPs, wireless connectivity, mmWave radar sensors and the CCStudio development ecosystem."
    }
  },
  "ind-infineon-company": {
    "title": {
      "zh": "公司 | Infineon Technologies",
      "en": "Company | Infineon Technologies"
    },
    "publisher": {
      "zh": "英飞凌",
      "en": "Infineon Technologies"
    },
    "url": "https://www.infineon.com/about/company",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "英飞凌官网公司页面：公司定位、愿景以及功率系统与物联网半导体业务概览。",
      "en": "Infineon corporate page: company positioning, vision and overview of its power-systems and IoT semiconductor business."
    }
  },
  "ind-infineon-glance": {
    "title": {
      "zh": "英飞凌一览 | Infineon Technologies",
      "en": "Infineon at a glance | Infineon Technologies"
    },
    "publisher": {
      "zh": "英飞凌",
      "en": "Infineon Technologies"
    },
    "url": "https://www.infineon.com/about/investor/infineon-at-a-glance",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "英飞凌投资者关系页面：产品组合概览，列出 AURIX、TRAVEO、IGBT、MOSFET、SiC、IPM、电源芯片与多种传感器。",
      "en": "Infineon investor page: portfolio overview listing AURIX, TRAVEO, IGBTs, MOSFETs, SiC, IPMs, power ICs and various sensors."
    }
  },
  "ind-quectel-company": {
    "title": {
      "zh": "公司 | 移远通信",
      "en": "Company | Quectel"
    },
    "publisher": {
      "zh": "移远通信",
      "en": "Quectel"
    },
    "url": "https://www.quectel.com/company/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "移远通信官网公司页面：定位为全球物联网解决方案提供商，连接设备、网络与服务。",
      "en": "Quectel corporate page: positions the company as a global IoT solutions provider connecting devices, networks and services."
    }
  },
  "ind-quectel-brochure": {
    "title": {
      "zh": "Quectel 产品手册 V8.4",
      "en": "Quectel Product Brochure V8.4"
    },
    "publisher": {
      "zh": "移远通信",
      "en": "Quectel"
    },
    "url": "https://www.quectel.com/content/uploads/2025/08/Quectel_Product_Brochure_V8.4.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "移远通信官方产品手册：蜂窝（5G/LTE 等）、GNSS、Wi-Fi/蓝牙、车载与智能模组等产品目录。",
      "en": "Quectel official product brochure: catalogue of cellular (5G/LTE etc.), GNSS, Wi-Fi/Bluetooth, automotive and smart modules."
    }
  },
  "ind-ublox-about": {
    "title": {
      "zh": "关于 u-blox",
      "en": "About u-blox"
    },
    "publisher": {
      "zh": "u-blox",
      "en": "u-blox"
    },
    "url": "https://www.u-blox.com/en/about",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "u-blox 官网关于页面：定位为面向汽车、工业与消费市场的定位和短距离通信技术供应商，并介绍其从 GNSS 扩展到蜂窝模组的发展历程。",
      "en": "u-blox About page: positions the company as a positioning and short-range communication technology provider for automotive, industrial and consumer markets and traces its expansion from GNSS into cellular modules."
    }
  },
  "ind-ublox-f11": {
    "title": {
      "zh": "u-blox 率先将首批 F11 产品推向市场",
      "en": "u-blox brings the first F11 products to market"
    },
    "publisher": {
      "zh": "u-blox",
      "en": "u-blox"
    },
    "url": "https://www.u-blox.com/en/f11-ultra-low-power-gnss-products",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "u-blox 官方新闻稿：F11 超低功耗 GNSS 平台及首批 F11 GNSS 芯片、模组和评估套件。",
      "en": "u-blox official press release: the F11 ultra-low-power GNSS platform and the first F11 GNSS chips, modules and evaluation kits."
    }
  },
  "ind-vector-about": {
    "title": {
      "zh": "关于 Vector",
      "en": "About Vector"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://www.vector.com/en/company/about-vector/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 官网关于页面：面向软件定义系统的软件生态、工具与服务，以及所服务的汽车、商用车、医疗、航空航天、铁路和工业等行业。",
      "en": "Vector's About page: its software ecosystem, tools and services for software-defined systems, and the industries it serves including automotive, commercial vehicles, MedTech, aerospace, railway and industrial."
    }
  },
  "ind-vector-canoe": {
    "title": {
      "zh": "CANoe：跨行业的 SIL/HIL 测试工具",
      "en": "CANoe: SIL & HIL Test Tool Across Industries"
    },
    "publisher": {
      "zh": "Vector Informatik",
      "en": "Vector Informatik"
    },
    "url": "https://www.vector.com/en/product/canoe/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Vector 官方 CANoe 产品页：用于 ECU、网络与分布式嵌入系统的开发、仿真、分析和测试，支持 SIL 与 HIL。",
      "en": "Vector's official CANoe product page: tooling for development, simulation, analysis and testing of ECUs, networks and distributed embedded systems, covering SIL and HIL."
    }
  },
  "ind-mathworks-factsheet": {
    "title": {
      "zh": "MathWorks 公司概况（2026 年韩文版公司资料表）",
      "en": "MathWorks Company Overview (2026 Korean-language fact sheet)"
    },
    "publisher": {
      "zh": "MathWorks",
      "en": "MathWorks"
    },
    "url": "https://kr.mathworks.com/content/dam/mathworks/fact-sheet/kr-2026-company-fact-sheet-8282v27.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MathWorks 官方公司资料表（韩文版）：介绍 MATLAB 与 Simulink 的定位以及公司概况。",
      "en": "Official MathWorks fact sheet (Korean edition): introduces the positioning of MATLAB and Simulink and gives a company overview."
    }
  },
  "ind-mathworks-embeddedcoder": {
    "title": {
      "zh": "使用 Embedded Coder 生成代码 - MATLAB & Simulink",
      "en": "Code Generation by Using Embedded Coder - MATLAB & Simulink"
    },
    "publisher": {
      "zh": "MathWorks",
      "en": "MathWorks"
    },
    "url": "https://de.mathworks.com/help/ecoder/gs/code-generation-workflows-with-embedded-coder.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "MathWorks 官方文档：Embedded Coder 扩展 MATLAB Coder 与 Simulink Coder，可为嵌入式处理器生成清晰、紧凑、高效的 C/C++ 代码。",
      "en": "MathWorks official documentation: Embedded Coder extends MATLAB Coder and Simulink Coder to generate readable, compact and efficient C/C++ code for embedded processors."
    }
  },
  "ind-elektrobit-about": {
    "title": {
      "zh": "关于 Elektrobit",
      "en": "About Elektrobit"
    },
    "publisher": {
      "zh": "Elektrobit",
      "en": "Elektrobit"
    },
    "url": "https://www.elektrobit.com/about/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Elektrobit 官网关于页面：公司概览及 AUTOSAR、ECU 开发、汽车网络安全与车载网络等产品导航。",
      "en": "Elektrobit About page: company overview and product navigation covering AUTOSAR, ECU development, automotive cybersecurity and in-vehicle networking."
    }
  },
  "ind-elektrobit-products": {
    "title": {
      "zh": "汽车软件解决方案 – Elektrobit",
      "en": "Automotive Software Solutions – Elektrobit"
    },
    "publisher": {
      "zh": "Elektrobit",
      "en": "Elektrobit"
    },
    "url": "https://www.elektrobit.com/services/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "Elektrobit 官方产品与服务页面：列出 EB tresos、EB corbos、EB zoneo、EB zentur 等产品线及相关工程服务。",
      "en": "Elektrobit official products and services page: lists product lines such as EB tresos, EB corbos, EB zoneo and EB zentur, plus related engineering services."
    }
  },
  "ind-bosch-company": {
    "title": {
      "zh": "博世移动出行公司板块",
      "en": "Company sector Bosch Mobility"
    },
    "publisher": {
      "zh": "博世移动出行",
      "en": "Bosch Mobility"
    },
    "url": "https://www.bosch-mobility.com/en/company/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "博世移动出行官方公司页面：博世集团最大业务板块、汽车行业供应商，以及 Energy、ADAS、Motion、Software、Services、Compute 六大领域。",
      "en": "Bosch Mobility official company page: the largest business sector of the Bosch Group and an automotive supplier, covering the domains Energy, ADAS, Motion, Software, Services and Compute."
    }
  },
  "ind-bosch-home": {
    "title": {
      "zh": "Bosch Mobility：出行主题与解决方案",
      "en": "Bosch Mobility: mobility topics and solutions"
    },
    "publisher": {
      "zh": "博世移动出行",
      "en": "Bosch Mobility"
    },
    "url": "https://www.bosch-mobility.com/en/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "博世移动出行官网首页：Energy、ADAS、Motion、Software、Service、Compute 等主题，以及制动、转向、动力总成、车辆计算机和控制单元等解决方案。",
      "en": "Bosch Mobility homepage: topics such as Energy, ADAS, Motion, Software, Service and Compute, and solutions including braking, steering, powertrain, vehicle computers and control units."
    }
  },
  "ind-zf-company": {
    "title": {
      "zh": "ZF 公司介绍",
      "en": "The ZF Company"
    },
    "publisher": {
      "zh": "采埃孚",
      "en": "ZF Friedrichshafen AG"
    },
    "url": "https://www.zf.com/mobile/en/company/company.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "采埃孚官网公司介绍：面向乘用车、商用车和工业技术的全球出行技术公司，提供产品与软件解决方案。",
      "en": "ZF official company page: a global mobility technology company serving passenger cars, commercial vehicles and industrial technology with products and software solutions."
    }
  },
  "ind-zf-products": {
    "title": {
      "zh": "产品与服务 - ZF",
      "en": "Products and Services - ZF"
    },
    "publisher": {
      "zh": "采埃孚",
      "en": "ZF Friedrichshafen AG"
    },
    "url": "https://www.zf.com/mobile/en/products/products_services.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "采埃孚官网产品页面：乘用车与商用车底盘、传动和软件方案，包括 cubiX、AKC、EasyTurn、X-by-Wire、CDC 与智能底盘传感器。",
      "en": "ZF official products page: passenger-car and commercial-vehicle chassis, driveline and software solutions including cubiX, AKC, EasyTurn, X-by-Wire, CDC and smart chassis sensors."
    }
  },
  "ind-siemens-about": {
    "title": {
      "zh": "关于西门子",
      "en": "About us | Siemens"
    },
    "publisher": {
      "zh": "西门子",
      "en": "Siemens"
    },
    "url": "https://www.siemens.com/en-us/company/about/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "西门子官网关于页面：以工业人工智能、自动化与电气化推动工厂、城市和交通转型的公司概览。",
      "en": "Siemens About page: company overview on using industrial AI, automation and electrification to transform factories, cities and transportation."
    }
  },
  "ind-siemens-tia": {
    "title": {
      "zh": "TIA Portal：高效工程的一体化平台",
      "en": "TIA Portal: One platform for efficient engineering"
    },
    "publisher": {
      "zh": "西门子",
      "en": "Siemens"
    },
    "url": "https://www.siemens.com/en-us/products/tia-portal/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "西门子官方 TIA Portal 产品页：一体化工程平台，集成 SIMATIC 控制器、STEP 7 编程、WinCC 可视化与 SINAMICS Startdrive 等。",
      "en": "Siemens official TIA Portal product page: an integrated engineering platform bringing together SIMATIC controllers, STEP 7 programming, WinCC visualization and SINAMICS Startdrive."
    }
  },
  "ind-tesla-10k": {
    "title": {
      "zh": "特斯拉公司 2025 财年年度报告（Form 10-K）",
      "en": "Tesla, Inc. Annual Report on Form 10-K for the fiscal year ended December 31, 2025"
    },
    "publisher": {
      "zh": "特斯拉（Tesla, Inc.）",
      "en": "Tesla, Inc."
    },
    "url": "https://www.sec.gov/Archives/edgar/data/1318605/000162828026003952/tsla-20251231.htm",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "特斯拉向美国证券交易委员会提交的 2025 财年 Form 10-K：业务概览、两大报告分部以及 Model 3、Model Y、Model S、Model X 与 Cybertruck 五款车型。",
      "en": "Tesla's Form 10-K for fiscal year 2025 filed with the SEC: business overview, two reportable segments and five consumer vehicles—Model 3, Model Y, Model S, Model X and Cybertruck."
    }
  },
  "ind-tesla-fsd": {
    "title": {
      "zh": "Full Self-Driving（监督版）| Tesla",
      "en": "Full Self-Driving (Supervised) | Tesla"
    },
    "publisher": {
      "zh": "特斯拉（Tesla, Inc.）",
      "en": "Tesla, Inc."
    },
    "url": "https://www.tesla.com/fsd",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "特斯拉官方 FSD 页面：介绍利用真实道路数据训练的 Full Self-Driving（Supervised）软件，启用时需驾驶员主动监督。",
      "en": "Tesla official FSD page: describes Full Self-Driving (Supervised) software trained on real-world driving data, requiring active driver supervision when enabled."
    }
  },
  "ind-deere-glance": {
    "title": {
      "zh": "John Deere 概览（2025 年 4 月）",
      "en": "John Deere at a Glance (April 2025)"
    },
    "publisher": {
      "zh": "约翰迪尔（Deere & Company）",
      "en": "Deere & Company"
    },
    "url": "https://johndeere.widen.net/content/7elh0p3lue/original/john-deere-at-a-glance_0425.pdf?u=47cufg",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "约翰迪尔官方公司概览：生产智能互联的农业、建筑与林业机械及应用，并开发发动机和传动部件。",
      "en": "John Deere official company overview: produces intelligent, connected agricultural, construction and forestry machines and applications, and develops engines and drivetrain components."
    }
  },
  "ind-deere-seespray": {
    "title": {
      "zh": "约翰迪尔推出升级版喷雾机技术",
      "en": "John Deere Introduces Updated Sprayer Technology"
    },
    "publisher": {
      "zh": "约翰迪尔（Deere & Company）",
      "en": "Deere & Company"
    },
    "url": "https://www.deere.com/en/news/all-news/deere-updated-sprayer-technology/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "约翰迪尔官方新闻：介绍 See & Spray 精准喷洒技术与 AutoTrac Vision 2.0 等精准农业能力。",
      "en": "John Deere official news release: introduces See & Spray precision spraying and precision-agriculture capabilities such as AutoTrac Vision 2.0."
    }
  }
})
    Object.assign(INDUSTRY_COMPANIES, {
  "upstream": [
    {
      "name": {
        "zh": "Arm",
        "en": "Arm"
      },
      "business": {
        "zh": "Arm 开发并授权处理器核心、GPU、NPU 与系统 IP 等计算平台技术，供半导体公司和设备厂商集成到 SoC 中，并提供配套开发工具与软件生态。",
        "en": "Arm develops and licenses compute-platform technology including processor cores, GPUs, NPUs and system IP for semiconductor companies and device makers to integrate into SoCs, supported by development tools and a software ecosystem."
      },
      "products": {
        "zh": "代表产品线包括 Cortex-A、Cortex-R、Cortex-M 处理器，Neoverse CPU，Mali GPU，Ethos NPU，以及计算子系统（CSS）、系统 IP、安全 IP 和开发工具。",
        "en": "Representative product lines include Cortex-A, Cortex-R and Cortex-M processors, Neoverse CPUs, Mali GPUs, Ethos NPUs, and compute subsystems (CSS), system IP, security IP and development tools."
      },
      "sources": [
        "ind-arm-about",
        "ind-arm-products"
      ]
    },
    {
      "name": {
        "zh": "新思科技（Synopsys）",
        "en": "Synopsys"
      },
      "business": {
        "zh": "新思科技提供芯片设计与验证用的电子设计自动化（EDA）软件、半导体 IP 和硬件仿真与原型验证系统；整合 Ansys 后，业务进一步覆盖仿真与分析，面向从硅到系统的工程流程。",
        "en": "Synopsys provides electronic design automation (EDA) software, semiconductor IP and hardware emulation and prototyping systems for chip design; with Ansys now part of the company, it also offers simulation and analysis for silicon-to-systems engineering."
      },
      "products": {
        "zh": "代表产品包括 Fusion Compiler、Custom Compiler、PrimeTime、VCS、ZeBu、HAPS、IC Validator，以及 DesignWare 接口、基础与安全 IP。",
        "en": "Representative products include Fusion Compiler, Custom Compiler, PrimeTime, VCS, ZeBu, HAPS and IC Validator, plus DesignWare interface, foundation and security IP."
      },
      "sources": [
        "ind-synopsys-about",
        "ind-synopsys-products"
      ]
    },
    {
      "name": {
        "zh": "台积电",
        "en": "TSMC"
      },
      "business": {
        "zh": "台积电（TSMC）采用纯晶圆代工模式，专注按照客户设计的芯片进行制造，不销售自有品牌芯片，并通过开放创新平台与先进封装等服务支持客户量产。",
        "en": "TSMC is a pure-play semiconductor foundry focused on manufacturing chips designed by its customers rather than selling its own branded chips, supporting customers through services such as its Open Innovation Platform and advanced packaging."
      },
      "products": {
        "zh": "工艺平台包括先进逻辑制程（如 2nm N2 纳米片工艺）、特色工艺，以及 3DFabric 三维硅堆叠与先进封装技术。",
        "en": "Its technology platforms include advanced logic processes such as the 2nm N2 nanosheet node, specialty technologies, and 3DFabric 3D silicon stacking and advanced packaging."
      },
      "sources": [
        "ind-tsmc-profile",
        "ind-tsmc-annual2025"
      ]
    }
  ],
  "chip-design": [
    {
      "name": {
        "zh": "意法半导体",
        "en": "STMicroelectronics"
      },
      "business": {
        "zh": "意法半导体（STMicroelectronics）是一家整合器件制造（IDM）半导体公司，设计并制造微控制器、微处理器、功率与模拟器件、MEMS 传感器及射频产品，服务汽车、工业、个人电子和通信设备等市场。",
        "en": "STMicroelectronics is an integrated device manufacturer (IDM) that designs and manufactures microcontrollers, microprocessors, power and analog devices, MEMS sensors and RF products for automotive, industrial, personal electronics and communications equipment markets."
      },
      "products": {
        "zh": "代表产品线包括 STM32 通用与车规微控制器、STM32Cube 软件与开发工具、Nucleo 与 Discovery 评估板，以及功率与模拟器件、电机驱动、MEMS 传感器和无线连接解决方案。",
        "en": "Representative product lines include STM32 general-purpose and automotive microcontrollers, STM32Cube software and tools, Nucleo and Discovery evaluation boards, as well as power and analog devices, motor drivers, MEMS sensors and wireless connectivity solutions."
      },
      "sources": [
        "ind-st-who-we-are",
        "ind-st-presentation"
      ]
    },
    {
      "name": {
        "zh": "德州仪器",
        "en": "Texas Instruments"
      },
      "business": {
        "zh": "德州仪器（TI）设计、制造并销售模拟与嵌入式半导体，产品用于汽车、工业、通信、医疗与消费电子等领域的电源管理、信号链、实时控制、传感与连接。",
        "en": "Texas Instruments designs, manufactures and sells analog and embedded semiconductors used for power management, signal chain, real-time control, sensing and connectivity in automotive, industrial, communications, medical and consumer applications."
      },
      "products": {
        "zh": "代表产品线包括 MSP430 微控制器、微处理器与 DSP、无线连接器件、mmWave 毫米波雷达传感器、CCStudio 开发工具，以及 DLP 数字微镜技术。",
        "en": "Representative product lines include MSP430 microcontrollers, microprocessors and DSPs, wireless connectivity devices, mmWave radar sensors, the CCStudio development ecosystem, and DLP digital micromirror technology."
      },
      "sources": [
        "ind-ti-about",
        "ind-ti-embedded"
      ]
    },
    {
      "name": {
        "zh": "英飞凌",
        "en": "Infineon Technologies"
      },
      "business": {
        "zh": "英飞凌是一家专注功率系统与物联网的半导体公司，提供功率半导体、微控制器、传感器与电源管理芯片，服务汽车、工业、消费电子和能源等应用。",
        "en": "Infineon Technologies is a semiconductor company focused on power systems and IoT, supplying power semiconductors, microcontrollers, sensors and power-management chips for automotive, industrial, consumer and energy applications."
      },
      "products": {
        "zh": "代表产品线包括 AURIX TriCore 与 TRAVEO T2G 微控制器、IGBT、MOSFET、SiC 与智能功率模块（IPM）、电源与保护芯片，以及电流、压力、雷达、磁位置与磁速度等传感器。",
        "en": "Representative product lines include AURIX TriCore and TRAVEO T2G microcontrollers, IGBTs, MOSFETs, SiC and intelligent power modules (IPMs), power supply and protection ICs, and sensors for current, pressure, radar, magnetic position and magnetic speed."
      },
      "sources": [
        "ind-infineon-company",
        "ind-infineon-glance"
      ]
    }
  ],
  "modules": [
    {
      "name": {
        "zh": "移远通信",
        "en": "Quectel"
      },
      "business": {
        "zh": "移远通信是一家全球物联网解决方案提供商，围绕蜂窝、卫星、GNSS 定位及 Wi-Fi／蓝牙等无线连接技术提供模组、天线与物联网服务，帮助设备接入网络与服务。",
        "en": "Quectel is a global IoT solutions provider offering modules, antennas and IoT services built around cellular, satellite, GNSS and Wi-Fi/Bluetooth connectivity to help devices connect to networks and services."
      },
      "products": {
        "zh": "代表产品包括 5G、LTE／LTE-A、Cat 1 bis、LPWA、车载、卫星、智能与 GNSS 模组，Wi-Fi／蓝牙模组、毫米波雷达产品、天线，以及 QuecPython 软件、ODM 与测试认证服务。",
        "en": "Representative products include 5G, LTE/LTE-A, Cat 1 bis, LPWA, automotive, satellite, smart and GNSS modules, Wi-Fi/Bluetooth modules, mmWave radar products and antennas, plus QuecPython software, ODM and testing and certification services."
      },
      "sources": [
        "ind-quectel-company",
        "ind-quectel-brochure"
      ]
    },
    {
      "name": {
        "zh": "u-blox",
        "en": "u-blox"
      },
      "business": {
        "zh": "u-blox 是一家总部位于瑞士的定位与无线通信半导体公司，提供 GNSS 定位芯片、模组与服务，以及蓝牙、Wi-Fi 等短距离通信产品，服务汽车、工业和消费市场。",
        "en": "u-blox is a Switzerland-based positioning and wireless communication semiconductor company offering GNSS positioning chips, modules and services, plus short-range Bluetooth and Wi-Fi products for automotive, industrial and consumer markets."
      },
      "products": {
        "zh": "代表产品包括 F11 超低功耗 GNSS 平台、X20 高精度定位平台及其 GNSS 芯片与模组、蓝牙与 Wi-Fi 模组、u-center 评估软件，以及 Thingstream 定位与物联网服务。",
        "en": "Representative products include the F11 ultra-low-power GNSS platform, the X20 high-precision positioning platform and related GNSS chips and modules, Bluetooth and Wi-Fi modules, u-center evaluation software, and Thingstream positioning and IoT services."
      },
      "sources": [
        "ind-ublox-about",
        "ind-ublox-f11"
      ]
    }
  ],
  "software-tools": [
    {
      "name": {
        "zh": "Vector Informatik",
        "en": "Vector Informatik"
      },
      "business": {
        "zh": "Vector Informatik 是面向软件定义系统的软件与工程工具供应商，为汽车、商用车、医疗、航空航天、铁路及工业物联网等行业的厂商提供覆盖开发与运维全生命周期的工具、嵌入式软件、硬件接口与服务。",
        "en": "Vector Informatik is a software and engineering-tool supplier for software-defined systems, providing tools, embedded software, hardware interfaces and services across the development and operations lifecycle to customers in automotive, commercial vehicle, MedTech, aerospace, railway and industrial IoT."
      },
      "products": {
        "zh": "代表产品包括 CANoe、CANalyzer 与 vTESTstudio 等网络和 ECU 开发测试工具，CANape 测量标定工具，PREEvision 电子电气架构设计工具，MICROSAR AUTOSAR 基础软件，以及 VN 系列总线接口硬件和 VectorCAST 测试工具。",
        "en": "Representative products include network and ECU development and test tools such as CANoe, CANalyzer and vTESTstudio, CANape measurement and calibration software, PREEvision E/E architecture design tooling, MICROSAR AUTOSAR basic software, VN-series bus interface hardware and VectorCAST testing tools."
      },
      "sources": [
        "ind-vector-about",
        "ind-vector-canoe"
      ]
    },
    {
      "name": {
        "zh": "MathWorks",
        "en": "MathWorks"
      },
      "business": {
        "zh": "MathWorks 是数学计算与模型化设计软件开发商，其 MATLAB 与 Simulink 帮助工程师和科学家进行算法开发、数据分析、系统仿真以及嵌入式系统的基于模型设计。",
        "en": "MathWorks develops mathematical computing and model-based design software; its MATLAB and Simulink products help engineers and scientists with algorithm development, data analysis, system simulation and Model-Based Design of embedded systems."
      },
      "products": {
        "zh": "代表产品包括 MATLAB 编程与数值计算环境、Simulink 多域系统仿真与基于模型设计环境，以及 Embedded Coder、MATLAB Coder 与 Simulink Coder 等面向嵌入式处理器的代码生成工具。",
        "en": "Representative products include the MATLAB programming and numerical computing environment, the Simulink block-diagram environment for multidomain simulation and Model-Based Design, and code generation tools for embedded processors such as Embedded Coder, MATLAB Coder and Simulink Coder."
      },
      "sources": [
        "ind-mathworks-factsheet",
        "ind-mathworks-embeddedcoder"
      ]
    },
    {
      "name": {
        "zh": "Elektrobit",
        "en": "Elektrobit"
      },
      "business": {
        "zh": "Elektrobit 是汽车嵌入式软件供应商，提供 AUTOSAR 基础软件、车载操作系统与中间件、ECU 开发工具、汽车网络安全产品及工程服务，帮助整车厂和供应商开发软件定义汽车。",
        "en": "Elektrobit is an automotive embedded-software supplier offering AUTOSAR basic software, in-vehicle operating systems and middleware, ECU development tooling, automotive cybersecurity products and engineering services for OEMs and suppliers building software-defined vehicles."
      },
      "products": {
        "zh": "代表产品包括 EB tresos（Classic AUTOSAR 操作系统、基础软件与配置工具）、EB corbos（面向高性能计算与 Adaptive AUTOSAR 的 Linux、中间件与工具）、EB zoneo 车载网络产品线和 EB zentur 嵌入式安全产品。",
        "en": "Representative products include EB tresos (Classic AUTOSAR operating systems, basic software and configuration tooling), EB corbos (Linux, middleware and tools for high-performance computing and Adaptive AUTOSAR), the EB zoneo in-vehicle networking product line and EB zentur embedded security products."
      },
      "sources": [
        "ind-elektrobit-about",
        "ind-elektrobit-products"
      ]
    }
  ],
  "integration": [
    {
      "name": {
        "zh": "博世移动出行",
        "en": "Bosch Mobility"
      },
      "business": {
        "zh": "博世移动出行是博世集团最大的业务板块和汽车行业主要供应商之一，整合能源、ADAS、运动控制、软件、服务与计算六大领域，提供电动化、自动化与软件定义汽车的整车级系统方案。",
        "en": "Bosch Mobility is the largest business sector of the Bosch Group and a major automotive supplier, pooling expertise in Energy, ADAS, Motion, Software, Services and Compute to deliver vehicle-level solutions for electrification, automation and software-defined mobility."
      },
      "products": {
        "zh": "代表产品与方案包括电驱与动力总成、制动与转向系统（如 ESP、iBooster 与线控制动）、ADAS 传感器与自动驾驶方案、车辆计算机、中央网关与控制单元，以及车载软件与诊断服务。",
        "en": "Representative products and solutions include electric drives and powertrains, braking and steering systems such as ESP, iBooster and brake-by-wire, ADAS sensors and automated driving, vehicle computers, central gateways and control units, plus automotive software and diagnostic services."
      },
      "sources": [
        "ind-bosch-company",
        "ind-bosch-home"
      ]
    },
    {
      "name": {
        "zh": "采埃孚",
        "en": "ZF"
      },
      "business": {
        "zh": "采埃孚（ZF）是一家全球性移动出行技术公司，为乘用车、商用车和工业技术领域提供动力传动、底盘、安全与自动化等系统及软件解决方案。",
        "en": "ZF is a global mobility technology company supplying driveline, chassis, safety and automation systems and software solutions for passenger cars, commercial vehicles and industrial technology."
      },
      "products": {
        "zh": "代表产品包括乘用车与商用车传动系统、底盘系统（如 cubiX 车辆运动控制、AKC、EasyTurn、CDC 与线控执行器）、安全系统、软件解决方案以及工业传动方案。",
        "en": "Representative products include driveline systems for passenger cars and commercial vehicles, chassis systems such as cubiX vehicle motion control, AKC, EasyTurn, CDC and x-by-wire actuators, safety systems, software solutions and industrial driveline systems."
      },
      "sources": [
        "ind-zf-company",
        "ind-zf-products"
      ]
    }
  ],
  "applications": [
    {
      "name": {
        "zh": "西门子",
        "en": "Siemens"
      },
      "business": {
        "zh": "西门子是一家聚焦工业自动化、数字化与电气化的技术公司，面向工厂、楼宇、电网与交通等场景提供自动化硬件、工业软件与数字化解决方案。",
        "en": "Siemens is a technology company focused on industrial automation, digitalization and electrification, providing automation hardware, industrial software and digital solutions for factories, buildings, power grids and transportation."
      },
      "products": {
        "zh": "代表产品包括 SIMATIC S7-1500 等可编程逻辑控制器、SIMATIC WinCC 可视化软件、SINAMICS 驱动与 Startdrive 调试工具、TIA Portal 一体化工程平台，以及 STEP 7 编程软件。",
        "en": "Representative products include SIMATIC S7-1500 and other programmable logic controllers, SIMATIC WinCC visualization software, SINAMICS drives with Startdrive commissioning tools, the TIA Portal integrated engineering platform and STEP 7 programming software."
      },
      "sources": [
        "ind-siemens-about",
        "ind-siemens-tia"
      ]
    },
    {
      "name": {
        "zh": "特斯拉",
        "en": "Tesla"
      },
      "business": {
        "zh": "特斯拉（Tesla）设计、开发、制造、销售和租赁高性能纯电动汽车与能源发电及储能系统，并日益通过人工智能相关软件与服务为客户提供增值功能。",
        "en": "Tesla designs, develops, manufactures, sells and leases high-performance fully electric vehicles and energy generation and storage systems, increasingly delivering AI-related software and services to customers."
      },
      "products": {
        "zh": "代表产品包括 Model 3、Model Y、Model S、Model X 与 Cybertruck 五款乘用车型，Powerwall 与 Megapack 等储能产品，以及需驾驶员主动监督的 Full Self-Driving（Supervised）驾驶辅助软件和车载软件与服务。",
        "en": "Representative products include five consumer vehicles (Model 3, Model Y, Model S, Model X and Cybertruck), energy storage products such as Powerwall and Megapack, and the Full Self-Driving (Supervised) driver-assistance software, which requires active driver supervision, plus in-vehicle software and services."
      },
      "sources": [
        "ind-tesla-10k",
        "ind-tesla-fsd"
      ]
    },
    {
      "name": {
        "zh": "约翰迪尔",
        "en": "John Deere"
      },
      "business": {
        "zh": "约翰迪尔生产智能互联的农业、建筑与林业机械及配套应用，并提供发动机与传动部件，业务覆盖农业、建筑、林业和动力系统等领域。",
        "en": "John Deere produces intelligent, connected agricultural, construction and forestry machines and applications, and supplies engines and drivetrain components for agriculture, construction, forestry and power-systems customers."
      },
      "products": {
        "zh": "代表产品包括拖拉机、联合收获机、喷雾机与建筑机械，以及 See & Spray 精准喷洒、AutoTrac 自动导航与 AutoTrac Vision 等精准农业技术。",
        "en": "Representative products include tractors, combine harvesters, sprayers and construction equipment, together with precision-agriculture technologies such as See & Spray, AutoTrac guidance and AutoTrac Vision."
      },
      "sources": [
        "ind-deere-glance",
        "ind-deere-seespray"
      ]
    }
  ]
})
    Object.assign(INDUSTRY_META, {
  "verifiedAt": "2026-12-17"
})
    Object.assign(RADAR_SOURCES, {
  "rad-riscv-espressif-c6": {
    "title": {
      "zh": "ESP32-C6 Wi-Fi 6 & BLE 5 & Thread/Zigbee SoC",
      "en": "ESP32-C6 Wi-Fi 6 & BLE 5 & Thread/Zigbee SoC"
    },
    "publisher": {
      "zh": "乐鑫科技（Espressif Systems）",
      "en": "Espressif Systems"
    },
    "url": "https://www.espressif.com.cn/ja-jp/products/socs/esp32-c6",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：ESP32-C6 为 32 位 RISC-V SoC，集成 2.4 GHz Wi-Fi 6、蓝牙 5（LE）与 802.15.4（Thread/Zigbee），支持 Matter。",
      "en": "Official product page: the ESP32-C6 is a 32-bit RISC-V SoC integrating 2.4 GHz Wi-Fi 6, Bluetooth 5 (LE) and 802.15.4 (Thread/Zigbee), with Matter support."
    }
  },
  "rad-riscv-micropython": {
    "title": {
      "zh": "MicroPython v1.24.0 发布说明",
      "en": "MicroPython v1.24.0 release notes"
    },
    "publisher": {
      "zh": "MicroPython 项目（GitHub）",
      "en": "MicroPython project (GitHub)"
    },
    "url": "https://github.com/micropython/micropython/releases/tag/v1.24.0",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方发布说明：新增 RP2350（Arm 与 RISC-V 两种模式）与 ESP32-C6 支持，并为 ESP32-C3/C6 启用 RISC-V 原生代码发射器。",
      "en": "Official release notes: adds RP2350 (in both Arm and RISC-V modes) and ESP32-C6 support, and enables the RISC-V native code emitter on ESP32-C3/C6."
    }
  },
  "rad-riscv-infineon-vp": {
    "title": {
      "zh": "英飞凌与 Synopsys 展示首款汽车 RISC-V MCU 虚拟原型",
      "en": "Infineon, Synopsys to show virtual prototype of first automotive RISC-V microcontroller"
    },
    "publisher": {
      "zh": "RISC-V International",
      "en": "RISC-V International"
    },
    "url": "https://riscv.org/blog/infineon-synopsys-to-show-virtual-prototype-of-first-automotive-risc-v-microcontroller/",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-03-06 的行业博客，转述英飞凌计划：虚拟原型用于流片前软件开发，不等于硅片量产，所提时间线属于路线图。",
      "en": "Industry blog dated 6 March 2025 relaying Infineon's plan: the virtual prototype targets pre-silicon software development and is not volume silicon; the timeline described is a roadmap."
    }
  },
  "rad-riscv-aurix-rc1": {
    "title": {
      "zh": "AURIX™ RC1 MCU",
      "en": "AURIX™ RC1 MCUs"
    },
    "publisher": {
      "zh": "英飞凌科技（Infineon Technologies）",
      "en": "Infineon Technologies"
    },
    "url": "https://www.infineon.com/products/microcontroller/32-bit-rc1",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "官方产品页：基于 RISC-V 的 AURIX 实时多核平台，虚拟原型现已可用，首批 RC1 硅片预计 2027 年提供；属于路线图，并非已量产。",
      "en": "Official product page: a RISC-V-based AURIX real-time multicore platform; a virtual prototype is available now and first RC1 silicon is expected in 2027. This is a roadmap, not volume production."
    }
  },
  "rad-riscv-m100": {
    "title": {
      "zh": "紫荆M100——全球首款量产上车的RISC-V车规级芯片正式发布",
      "en": "Cercis M100: company announcement of a RISC-V automotive-grade MCU in mass production"
    },
    "publisher": {
      "zh": "紫荆半导体",
      "en": "Cercis Semiconductor"
    },
    "url": "http://www.cercis-semi.com.cn/index.php/2025/12/19/%e7%b4%ab%e8%8d%86m100-%e5%85%a8%e7%90%83%e9%a6%96%e6%ac%be%e9%87%8f%e4%ba%a7%e4%b8%8a%e8%bd%a6%e7%9a%84risc-v%e8%bd%a6%e8%a7%84%e7%ba%a7%e8%8a%af%e7%89%87%e6%ad%a3%e5%bc%8f%e5%8f%91%e5%b8%83/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "公司新闻稿：称 M100 于 2025-12-18 量产上车，用于组合大灯、氛围灯、组合开关等车身控制；‘全球首款’为公司口径。",
      "en": "Company press release: says M100 entered mass production on 18 December 2025 for body functions such as headlamp assemblies, ambient lighting and switches. The ‘world's first’ claim is the company's own."
    }
  },
  "rad-riscv-hunan": {
    "title": {
      "zh": "湖南造RISC-V车规芯片量产上车",
      "en": "Hunan-made RISC-V automotive chips enter volume production"
    },
    "publisher": {
      "zh": "湖南省人民政府门户网站（来源：湖南日报）",
      "en": "People's Government of Hunan Province portal (source: Hunan Daily)"
    },
    "url": "https://searchs.hunan.gov.cn/hnszf/hnyw/sy/hnyw1/202611/t20261118_34104125.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-11-18 官方报道：M100 已通过多项认证并量产上车，公司车规芯片累计发货突破 1000 万颗；1000 万为全部车规产品口径，并含企业自报成分。",
      "en": "Official report dated 18 November 2026: M100 has passed several certifications and entered volume installation; cumulative automotive-grade chip shipments exceeded 10 million units. The 10 million figure covers all of the company's automotive products and is company-reported."
    }
  },
  "rad-ai-stm32n6": {
    "title": {
      "zh": "意法半导体以新型 NPU 加速 STM32 微控制器推动边缘 AI",
      "en": "STMicroelectronics to boost AI at the edge with new NPU-accelerated STM32 microcontrollers"
    },
    "publisher": {
      "zh": "意法半导体（STMicroelectronics）",
      "en": "STMicroelectronics"
    },
    "url": "https://newsroom.st.com/media-center/press-item.html/p4665.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2024 年 12 月新闻稿：STM32N6 首次集成 Neural-ART 加速器，约 300 个可配置 MAC、最高 600 GOPS，厂商称相对典型高端 STM32 最高 600 倍机器学习性能；600 倍等为厂商口径。",
      "en": "Press release of December 2024: STM32N6 is the first to embed the Neural-ART accelerator, with nearly 300 configurable MACs and up to 600 GOPS; ST claims up to 600x machine-learning performance versus a typical high-end STM32. Those multiples are vendor claims."
    }
  },
  "rad-ai-ra8p1": {
    "title": {
      "zh": "瑞萨以 1GHz RA8P1 微控制器树立 MCU 性能新标杆",
      "en": "Renesas Sets New MCU Performance Bar with 1-GHz RA8P1 Devices with AI Acceleration"
    },
    "publisher": {
      "zh": "瑞萨电子（Renesas Electronics）",
      "en": "Renesas Electronics"
    },
    "url": "https://www.renesas.com/en/about/newsroom/renesas-sets-new-mcu-performance-bar-1-ghz-ra8p1-devices-ai-acceleration",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-07-01 新闻稿：1 GHz Cortex-M85 与 250 MHz Cortex-M33 搭配 Arm Ethos-U55 NPU，厂商称在 500 MHz 下提供 256 GOPS、CPU 超过 7300 CoreMarks；性能为厂商标称。",
      "en": "Press release dated 1 July 2025: a 1 GHz Cortex-M85 and 250 MHz Cortex-M33 paired with an Arm Ethos-U55 NPU, which Renesas says delivers 256 GOPS at 500 MHz, plus more than 7300 CoreMarks from the CPU. Performance figures are vendor claims."
    }
  },
  "rad-ai-mlperf-tiny": {
    "title": {
      "zh": "MLPerf Tiny v1.2 结果",
      "en": "MLPerf Tiny v1.2 Results"
    },
    "publisher": {
      "zh": "MLCommons",
      "en": "MLCommons"
    },
    "url": "https://mlcommons.org/2024/04/mlperf-tiny-v1-2-results/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2024-04-17 独立基准结果：91 项性能结果（含 18 项能耗），来自 Bosch、Qualcomm、Renesas、ST、Syntiant 等；被测网络通常小于 100 kB，处理音频与视觉等传感器数据。",
      "en": "Independent benchmark results dated 17 April 2024: 91 performance results including 18 energy measurements, from Bosch, Qualcomm, Renesas, ST, Syntiant and others; the networks tested are typically under 100 kB and process audio and vision sensor data."
    }
  },
  "rad-ai-alif": {
    "title": {
      "zh": "以第二代低功耗 Ensemble MCU 开拓端侧生成式 AI",
      "en": "Pioneering Gen AI in Edge and Endpoint Devices with 2nd Generation Low-Power Ensemble MCUs"
    },
    "publisher": {
      "zh": "Alif Semiconductor",
      "en": "Alif Semiconductor"
    },
    "url": "https://alifsemi.com/press-release/alif-semiconductor-pioneers-generative-ai-in-edge-and-endpoint-devices-with-2nd-generation-low-power-ensemble-mcus/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-01-07 新闻稿：第二代 E4/E6/E8 集成 Ethos-U85、支持 transformer 算子，仅供主要客户送样；第一代 E1/E3/E5/E7 才处于量产。属发布阶段的路线图。",
      "en": "Press release dated 7 January 2025: the second-generation E4/E6/E8 integrates Ethos-U85 with support for transformer operators and was available only as samples for lead customers; only the first-generation E1/E3/E5/E7 was in volume production. This is a launch-stage roadmap."
    }
  },
  "rad-zonal-bmw": {
    "title": {
      "zh": "宝马新世代的四个‘超级大脑’",
      "en": "Four ‘Superbrains’ for the Neue Klasse by BMW"
    },
    "publisher": {
      "zh": "宝马集团（BMW Group）",
      "en": "BMW Group"
    },
    "url": "https://www.bmwgroup.com/en/news/allgemein/2025/superbrains.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-03-11 官方技术介绍：四个高性能计算机加四个区域（前、中、后、顶）的区域控制器；宝马称该区域线束较上一代少约 600 米、线束重量降低约 30%，为厂商口径。",
      "en": "Official technology feature dated 11 March 2025: four high-performance computers plus zonal controllers in four zones (front, centre, rear, roof); BMW says the zonal wiring harness uses about 600 metres less wiring and is about 30% lighter than the previous generation. These are manufacturer figures."
    }
  },
  "rad-zonal-bmw-production": {
    "title": {
      "zh": "需求旺盛：宝马两班制生产 iX3",
      "en": "High demand: BMW produces the iX3 in two shifts"
    },
    "publisher": {
      "zh": "electrive.com",
      "en": "electrive.com"
    },
    "url": "https://www.electrive.com/2026/03/13/high-demand-bmw-produces-the-ix3-in-two-shifts/",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-03-13 行业媒体报道：iX3 于 2025 年 10 月在德布勒森投产，2026 年 1 月首批交付；用于佐证量产时点，非官方文件。",
      "en": "Trade press report dated 13 March 2026: iX3 series production began in October 2025 in Debrecen, with first deliveries in January 2026; used to corroborate timing, not an official document."
    }
  },
  "rad-zonal-vw-cea": {
    "title": {
      "zh": "大众汽车集团中国启动首个本地开发的区域电子电气架构量产",
      "en": "Volkswagen Group China starts production of its first locally developed zonal electronic architecture"
    },
    "publisher": {
      "zh": "大众汽车集团（Volkswagen Group）",
      "en": "Volkswagen Group"
    },
    "url": "https://www.volkswagen-group.com/en/press-releases/volkswagen-group-china-starts-production-of-its-first-locally-developed-zonal-electronic-architecture-20144",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-01-28 新闻稿：CEA 区域架构随 ID. UNYX 07 投产，采用高性能中央计算、可整车 OTA；公司称 ECU 数量较上一代减少约 30%、概念到量产 18 个月，均属厂商口径。",
      "en": "Press release dated 28 January 2026: the CEA zonal architecture entered production with the ID. UNYX 07, using high-performance central computing and OTA updatability; the company says ECU count falls by around 30% versus the previous generation and concept-to-production took 18 months. Both are vendor figures."
    }
  },
  "rad-zonal-nxp-s32k5": {
    "title": {
      "zh": "全新 S32K5 微控制器系列推进区域 SDV 架构并扩展恩智浦 CoreRide 平台",
      "en": "New S32K5 Microcontroller Family Advances Zonal SDV Architectures and Extends the NXP CoreRide Platform"
    },
    "publisher": {
      "zh": "恩智浦半导体（NXP Semiconductors）",
      "en": "NXP Semiconductors"
    },
    "url": "https://www.nxp.com/company/about-nxp/newsroom/NW-NEW-S32K5-MICROCONTROLLER",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-03-11 新闻稿：16nm FinFET、内嵌 MRAM、Cortex 内核最高 800 MHz、集成以太网交换、ASIL-D 隔离；计划 2025 年第三季度向主要客户送样，并非量产装机证据。",
      "en": "Press release dated 11 March 2025: 16nm FinFET, embedded MRAM, Cortex cores up to 800 MHz, integrated Ethernet switch and ASIL-D isolation; sampling with lead customers was planned for Q3 2025. This is not evidence of volume deployment."
    }
  },
  "rad-zonal-ieee-reliability": {
    "title": {
      "zh": "降低向区域汽车架构转型的风险：可靠性挑战与控制",
      "en": "De-Risking the Transition to Zonal Automotive Architectures: Reliability Challenges and Controls"
    },
    "publisher": {
      "zh": "IEEE（演讲者来自 Rivian 与 Volkswagen Group Technologies）",
      "en": "IEEE (speaker from Rivian and Volkswagen Group Technologies)"
    },
    "url": "https://origin-ieeetv18.ieee.org/index%2ephp/repp/de-risking-the-transition-to-zonal-automotive-architectures-reliability-challenges",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE 专家演讲摘要：区域控制器整合车身、座椅、热管理等功能会带来 eFuse、高 I/O、更密集 PCBA 等可靠性挑战；属专家观点，并非定量研究。",
      "en": "Abstract of an IEEE expert talk: consolidating body, seating and thermal functions into zonal controllers brings eFuse reliance, higher I/O counts and denser PCBAs, creating new reliability challenges. Expert opinion, not a quantitative study."
    }
  },
  "rad-zonal-convio": {
    "title": {
      "zh": "ConvIO：汽车区域 E/E 架构中输入输出汇聚框架",
      "en": "ConvIO: A Framework for Convergence of Inputs and Outputs in Automotive Zonal E/E Architectures"
    },
    "publisher": {
      "zh": "IEEE Access",
      "en": "IEEE Access"
    },
    "url": "https://ieeexplore.ieee.org/document/11585779",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026 年 IEEE Access 论文；在真实纯电卡车项目中，四个区域聚合器会引入额外电子硬件与工作量；属单案例研究，不能外推为所有架构。",
      "en": "IEEE Access paper (2026); in a real battery-electric truck project, using four zonal aggregators introduced additional electronic hardware and associated effort. A single-case study that should not be generalised to all architectures."
    }
  },
  "rad-soa-ap-survey": {
    "title": {
      "zh": "跨越鸿沟：AUTOSAR AP 已进入早期大众采用阶段（2025 年 AP 应用调研）",
      "en": "Crossing the Chasm: AUTOSAR AP Has Entered the Early Majority Adoption Phase — Findings from the 2025 AUTOSAR AP Application Survey"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/user_upload/202512_AUTOSAR_AP_Crossing_Chasm_EN.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "AUTOSAR 中国 Hub 的 2025 年调研报告（2025-12 发布）：称 AP 已进入早期大众阶段、部分 OEM 与 Tier-1 在智驾与座舱域控量产；17.46% 受访企业计划一年内引入 AP。样本为受访企业，非全市场统计。",
      "en": "Report on the AUTOSAR China Hub 2025 survey (published December 2025): says AP has entered the early-majority phase, with some OEMs and Tier-1s in mass production in intelligent-driving and cockpit domain controllers; 17.46% of surveyed enterprises plan to introduce AP within a year. The sample is surveyed enterprises, not the whole market."
    }
  },
  "rad-soa-capi": {
    "title": {
      "zh": "AUTOSAR 发布 CAPI 1.0：迈向软件定义与 AI 定义汽车的全球软件平台",
      "en": "AUTOSAR Releases CAPI 1.0 — A Major Milestone Towards the Global Software Platform for Software-Defined and AI-Defined Vehicles"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/fileadmin/user_upload/Documents/Annoucements/Announcement_CAPI_Release_1.0_EN-3.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026 年公告：CAPI 1.0 是 AP 首个通用实现，含源代码与代码生成器；公告称 AP 已在奥迪、宝马、奔驰、大众、沃尔沃、小鹏、小米等 14 家车企的量产项目中部署，属联盟自报。",
      "en": "2026 announcement: CAPI 1.0 is a common implementation of AP including source code and code generators; the announcement says AP is deployed in production vehicle programmes at 14 OEMs including Audi, BMW, Mercedes-Benz, Volkswagen, Volvo, XPeng and Xiaomi. This is an alliance self-report."
    }
  },
  "rad-soa-r25-11": {
    "title": {
      "zh": "AUTOSAR R25-11 发布活动",
      "en": "AUTOSAR Release Event R25-11"
    },
    "publisher": {
      "zh": "AUTOSAR",
      "en": "AUTOSAR"
    },
    "url": "https://www.autosar.org/news-events/detail/autosar-release-event-r25-11",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-11 发布的 R25-11 说明：Adaptive 与 Classic 两平台共引入 10 个新概念、面向统一 E/E 架构，并强化平台无关的应用接口与 CAPI 的定位。",
      "en": "Description of the R25-11 release (November 2025): 10 new concepts across the Adaptive and Classic platforms aimed at a unified E/E architecture, plus harmonised platform-independent application interfaces and a central role for CAPI."
    }
  },
  "rad-soa-soafee": {
    "title": {
      "zh": "松下汽车系统加入 SOAFEE SIG 指导委员会",
      "en": "Panasonic Automotive Systems Joins SOAFEE SIG Governing Body"
    },
    "publisher": {
      "zh": "SOAFEE",
      "en": "SOAFEE"
    },
    "url": "https://www.soafee.io/news/2025/panasonic-announcement/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-06-02 联盟新闻：SOAFEE 聚焦云原生开发环境与设备虚拟化，以支持软件定义汽车的持续交付；这是行业联盟倡议，不是 AUTOSAR 规范。",
      "en": "Alliance news dated 2 June 2025: SOAFEE focuses on a cloud-native development environment and device virtualisation to support continuous delivery for software-defined vehicles. It is an industry alliance initiative, not an AUTOSAR specification."
    }
  },
  "rad-sec-vca": {
    "title": {
      "zh": "网络安全与软件更新",
      "en": "Cyber Security and Software Updating"
    },
    "publisher": {
      "zh": "英国车辆认证局（Vehicle Certification Agency, VCA）",
      "en": "Vehicle Certification Agency (VCA), UK"
    },
    "url": "https://www.vehicle-certification-agency.gov.uk/connected-and-automated-vehicles/cyber-security-and-software-updating/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "监管机构说明（2026-05-22 更新）：UN R155/R156 的适用范围与时间表（新车型 2022-07、既有车型 2024-07-07）、基于审核的 CSMS/SUMS、仅整车厂能获证及供应链传导；并给出与 ISO/SAE 21434、ISO 24089 的对应。",
      "en": "Regulator guidance (updated 22 May 2026): scope and dates for UN R155/R156 (new types July 2022, existing types 7 July 2024), audit-based CSMS/SUMS, approval available only to vehicle manufacturers and cascade down the supply chain; also maps them to ISO/SAE 21434 and ISO 24089."
    }
  },
  "rad-sec-gb44495": {
    "title": {
      "zh": "GB 44495-2024 汽车整车信息安全技术要求",
      "en": "GB 44495-2024 Technical requirements for vehicle cybersecurity"
    },
    "publisher": {
      "zh": "国家市场监督管理总局、国家标准化管理委员会（国家标准全文公开系统）",
      "en": "SAMR / SAC (National Public Service Platform for Standards Information)"
    },
    "url": "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=2DB552CAA58F589705C3DC7AD47AC2AB",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "强制性国家标准：2024-08-23 发布、2026-01-01 实施；适用于 M、N 类及至少装有一个电子控制单元的 O 类车辆。",
      "en": "Mandatory national standard: published 23 August 2024, effective 1 January 2026; applies to M and N category vehicles and O category vehicles with at least one electronic control unit."
    }
  },
  "rad-sec-gb44496": {
    "title": {
      "zh": "GB 44496-2024 汽车软件升级通用技术要求",
      "en": "GB 44496-2024 General technical requirements for software update of vehicles"
    },
    "publisher": {
      "zh": "国家市场监督管理总局、国家标准化管理委员会（国家标准全文公开系统）",
      "en": "SAMR / SAC (National Public Service Platform for Standards Information)"
    },
    "url": "https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=8BC0D8B44DD4E71F9557BADE5175565A",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "强制性国家标准：2024-08-23 发布、2026-01-01 实施；适用于具备软件升级功能的 M、N、O 类车辆。",
      "en": "Mandatory national standard: published 23 August 2024, effective 1 January 2026; applies to M, N and O category vehicles that support software updates."
    }
  },
  "rad-sec-cra-ec": {
    "title": {
      "zh": "网络弹性法案（CRA）",
      "en": "Cyber Resilience Act"
    },
    "publisher": {
      "zh": "欧盟委员会（European Commission）",
      "en": "European Commission"
    },
    "url": "https://digital-strategy.ec.europa.eu/en/policies/cyber-resilience-act",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "欧委会政策页（2026-11-23 更新）：CRA 于 2024-12-10 生效，报告义务自 2026-09-11 适用，主要义务自 2027-12-11 适用。",
      "en": "European Commission policy page (updated 23 November 2026): the CRA entered into force on 10 December 2024, reporting obligations apply from 11 September 2026 and the main obligations from 11 December 2027."
    }
  },
  "rad-sec-cra-ncsc": {
    "title": {
      "zh": "欧盟网络弹性法案",
      "en": "EU Cyber Resilience Act"
    },
    "publisher": {
      "zh": "爱尔兰国家网络安全中心（NCSC Ireland）",
      "en": "NCSC Ireland"
    },
    "url": "https://www.ncsc.gov.ie/cra/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "监管机构说明（2026-09-11 更新）：24 小时预警、72 小时通报、最终报告等报告时限；2027-12 前已投放市场的存量产品仍受报告义务约束。",
      "en": "Regulator guidance (updated 11 September 2026): reporting deadlines of a 24-hour early warning, a 72-hour notification and a final report; legacy products placed on the market before December 2027 remain subject to reporting obligations."
    }
  },
  "rad-sec-cra-exclusion": {
    "title": {
      "zh": "欧盟网络弹性法案下的排除与过渡范围",
      "en": "Exclusions And Transitional Scope Under The EU Cyber Resilience Act"
    },
    "publisher": {
      "zh": "Legal 500 / GTG Legal",
      "en": "Legal 500 / GTG Legal"
    },
    "url": "https://www.legal500.com/intelligence/european-union/technology/exclusions-and-transitional-scope-under-the-eu-cyber-resilience-act",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-09-05 法律实务文章：CRA 第 2(2)(c) 条排除整车，理由指向 2019/2144 型式批准及 UN R155/R156；整车体系内交付的系统被排除，同一系统在体系外单独销售仍在 CRA 范围。属二手法律解读。",
      "en": "Legal practice article dated 5 September 2025: CRA Article 2(2)(c) excludes motor vehicles, pointing to type approval under Regulation 2019/2144 and UN R155/R156; systems delivered inside approved vehicles are excluded, while the same systems sold separately remain in scope. Secondary legal analysis."
    }
  },
  "rad-sec-iso21434": {
    "title": {
      "zh": "ISO/SAE 21434:2021 道路车辆—网络安全工程",
      "en": "ISO/SAE 21434:2021 Road vehicles — Cybersecurity engineering"
    },
    "publisher": {
      "zh": "ISO / SAE International",
      "en": "ISO / SAE International"
    },
    "url": "https://www.iso.org/standard/70918.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "国际标准（2021-08 发布）：规定车辆 E/E 系统全生命周期的网络安全风险管理工程要求，涵盖概念、开发、生产、运行、维护与退役。",
      "en": "International standard (published August 2021): engineering requirements for cybersecurity risk management across the lifecycle of vehicle E/E systems, from concept and development to production, operation, maintenance and decommissioning."
    }
  },
  "rad-matter-thread14": {
    "title": {
      "zh": "Thread 1.4 让不同生态、不同品牌的智能设备协同工作",
      "en": "Thread 1.4 Paves The Path For Smart Devices To Work Together, Regardless Of Their Ecosystem Or Manufacturer"
    },
    "publisher": {
      "zh": "Thread Group",
      "en": "Thread Group"
    },
    "url": "https://threadgroup.org/newsroom/blog/thread-14-paves-the-path-for-smart-devices-to-work-together-regardless-of-their-ecosystem-or-manufacturer",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2024-09-04 官方发布：Thread 1.4 规范与认证计划开放；统一跨生态加入既有网络、Thread-over-Infrastructure（利用 Wi-Fi/以太网）、云连接标准路径、批量调试与网络诊断。",
      "en": "Official announcement dated 4 September 2024: Thread 1.4 specification and certification programme open; it standardises joining an existing network across ecosystems, Thread-over-Infrastructure using Wi-Fi/Ethernet, a standard cloud path, commissioning at scale and network diagnostics."
    }
  },
  "rad-matter-csa14": {
    "title": {
      "zh": "Matter 1.4 让智能家居能力更强",
      "en": "Matter 1.4 Enables More Capable Smart Homes"
    },
    "publisher": {
      "zh": "连接标准联盟（Connectivity Standards Alliance, CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/newsroom/matter-1.4-enables-more-capable-smart-homes/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2024-11-07 官方新闻稿：新增可认证的 Home Router & Access Point（Wi-Fi AP 加 Thread 边界路由器）、Enhanced Multi-Admin（可选体验）、光伏/电池/热泵/热水器等能源设备类型，并优化间歇连接设备。",
      "en": "Press release dated 7 November 2024: adds certifiable Home Routers and Access Points (Wi-Fi AP plus Thread Border Router), Enhanced Multi-Admin (an optional experience) and energy device types such as solar, batteries, heat pumps and water heaters, plus optimisations for intermittently connected devices."
    }
  },
  "rad-matter-csa15": {
    "title": {
      "zh": "Matter 1.5 引入摄像头、关闭类设备与增强能源管理",
      "en": "Matter 1.5 Introduces Cameras, Closures, and Enhanced Energy Management Capabilities"
    },
    "publisher": {
      "zh": "连接标准联盟（Connectivity Standards Alliance, CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/newsroom/matter-1-5-introduces-cameras-closures-and-enhanced-energy-management-capabilities/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-11-20 官方新闻稿：新增摄像头（WebRTC、STUN/TURN、多流、云台、隐私区、本地或云存储）、关闭类设备、土壤传感器、电价与碳强度数据、TCP 大消息。",
      "en": "Press release dated 20 November 2025: adds cameras (WebRTC, STUN/TURN, multi-stream, pan-tilt-zoom, privacy zones, local or cloud storage), closures, soil sensors, tariff and carbon-intensity data, and large-message support over TCP."
    }
  },
  "rad-matter-csa151": {
    "title": {
      "zh": "Matter 1.5.1：提升摄像头性能并扩展设备灵活性",
      "en": "Matter 1.5.1: Enhancing Camera Performance and Expanding Device Flexibility"
    },
    "publisher": {
      "zh": "连接标准联盟（Connectivity Standards Alliance, CSA）",
      "en": "Connectivity Standards Alliance (CSA)"
    },
    "url": "https://csa-iot.org/newsroom/matter-1-5-1-enhancing-camera-performance-and-expanding-device-flexibility/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-03-31 官方新闻稿：多流音视频、HEIC 快照、HLS/DASH 录制上传、云台稳健性，以及门铃、提示器与对讲设备改进。",
      "en": "Press release dated 31 March 2026: multi-stream audio and video, HEIC snapshots, HLS/DASH recording upload, PTZ robustness, and improvements to doorbells, chimes and intercoms."
    }
  },
  "rad-matter-espressif-cert": {
    "title": {
      "zh": "乐鑫 ESP32-C6 通过 Thread 1.4 互操作认证",
      "en": "Espressif’s ESP32-C6 Achieves Thread 1.4 Interoperability Certification"
    },
    "publisher": {
      "zh": "乐鑫科技（Espressif Systems）",
      "en": "Espressif Systems"
    },
    "url": "https://www.espressif.com.cn/zh-hans/node/8243",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-01-24 官方新闻：ESP32-C6 经 Thread Group 授权实验室测试，获 Thread 1.4 互操作认证；页面抓取返回 403，内容据搜索摘要。",
      "en": "Official press release dated 24 January 2025: the ESP32-C6 was tested by a Thread Group authorised laboratory and achieved Thread 1.4 interoperability certification; the page returned 403 on fetch, so details come from the search snippet."
    }
  },
  "rad-matter-ieee-controllers": {
    "title": {
      "zh": "功能之乱：理解 IoT Matter 控制器异构性中的安全风险",
      "en": "Chaos of Functionalities: Understanding Security Risks in Heterogeneity of IoT Matter Controllers"
    },
    "publisher": {
      "zh": "IEEE",
      "en": "IEEE"
    },
    "url": "https://ieeexplore.ieee.org/document/11354893",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "IEEE 论文（检索结果可见，2026 年）：研究不同厂商 Matter 控制器实现中的安全缺陷，说明协议统一不代表实现一致；具体结论以论文原文为准。",
      "en": "IEEE paper (indexed in 2026): studies security flaws across Matter controller implementations from different vendors, showing that a common protocol does not mean identical implementations. Consult the paper for its precise findings."
    }
  },
  "rad-matter-samsung": {
    "title": {
      "zh": "三星 SmartThings 成为业内首个支持 Matter 摄像头的平台",
      "en": "Samsung SmartThings Becomes the Industry’s First To Support Matter Cameras"
    },
    "publisher": {
      "zh": "三星新闻室（Samsung Newsroom）",
      "en": "Samsung Newsroom"
    },
    "url": "https://news.samsung.com/global/samsung-smartthings-becomes-the-industrys-first-to-support-matter-cameras",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025 年 12 月三星新闻稿：SmartThings 支持 Matter 1.5，并称是首个支持 Matter 摄像头标准的平台；‘首个’为公司口径，页面抓取超时，事实据搜索摘要。",
      "en": "Samsung press release of December 2025: SmartThings supports Matter 1.5 and is described as the first platform to support Matter cameras; ‘first’ is the company's claim and the page timed out on fetch, so the facts come from the search snippet."
    }
  },
  "rad-oss-opentitan": {
    "title": {
      "zh": "OpenTitan 量产出货",
      "en": "OpenTitan shipping in production"
    },
    "publisher": {
      "zh": "Google Open Source Blog",
      "en": "Google Open Source Blog"
    },
    "url": "https://opensource.googleblog.com/2026/03/opentitan-shipping-in-production.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-03-04 官方博客：OpenTitan 已用于市售 Chromebook，首颗由 Nuvoton 生产；称其为首个支持 SLH-DSA 后量子安全启动的商业化开源 RoT，功能与代码覆盖率均超 90%、275 名以上贡献者（项目自报）。",
      "en": "Official blog dated 4 March 2026: OpenTitan is shipping in commercially available Chromebooks, with Nuvoton producing the first part; it is described as the first commercially available open-source RoT supporting SLH-DSA post-quantum secure boot, with functional and code coverage above 90% and 275+ contributors (project self-reported)."
    }
  },
  "rad-oss-opentitan-2025": {
    "title": {
      "zh": "OpenTitan 生产级硅片开始制造",
      "en": "Fabrication begins for production OpenTitan silicon"
    },
    "publisher": {
      "zh": "Google Open Source Blog",
      "en": "Google Open Source Blog"
    },
    "url": "https://opensource.googleblog.com/2025/02/fabrication-begins-for-production-opentitan-silicon.html",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2025-02-06 官方博客：Nuvoton 开始生产级 OpenTitan 硅片制造，工程样品供实验室测试，2025 年春季起扩大供应。",
      "en": "Official blog dated 6 February 2025: Nuvoton began fabrication of production OpenTitan silicon, with engineering samples for lab testing and larger volumes from spring 2025."
    }
  },
  "rad-oss-rva23": {
    "title": {
      "zh": "RISC-V 宣布 RVA23 配置文件获批",
      "en": "RISC-V Announces Ratification of the RVA23 Profile Standard"
    },
    "publisher": {
      "zh": "RISC-V International",
      "en": "RISC-V International"
    },
    "url": "https://riscv.org/blog/riscv-announces-ratification-of-the-rva23-profile-standard/",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2024-10-21 官方公告：面向运行富操作系统的 64 位 RISC-V 应用处理器，RVA23 把向量扩展与虚拟化（Hypervisor）扩展列为必选，为软件提供统一目标。",
      "en": "Official announcement dated 21 October 2024: for 64-bit RISC-V application processors running rich operating systems, RVA23 makes the Vector and Hypervisor extensions mandatory, giving software a common target."
    }
  },
  "rad-oss-openroad": {
    "title": {
      "zh": "OpenROAD 2025：夯实芯片设计与生态基础",
      "en": "OpenROAD 2025: Strengthening the foundation for Chip Design and the Ecosystem"
    },
    "publisher": {
      "zh": "OpenROAD",
      "en": "OpenROAD"
    },
    "url": "https://openroad.org/openroad-2025-strengthening-the-foundation-for-chip-design-and-the-ecosystem",
    "kind": "B",
    "accessed": "2026-12-17",
    "note": {
      "zh": "项目自述年度总结：2025 年在 CTS、QoR、可扩展性与新封装挑战上取得进展，自报在约 90% 设计上时序 QoR 持平或更好；属项目自选基准。",
      "en": "Project self-report for 2025: progress on CTS, QoR, extensibility and emerging packaging challenges, self-reporting equal or better timing QoR on about 90% of designs; based on the project's own benchmarks."
    }
  },
  "rad-oss-riscv-annual": {
    "title": {
      "zh": "RISC-V 2025 年度报告",
      "en": "RISC-V Annual Report 2025"
    },
    "publisher": {
      "zh": "RISC-V International",
      "en": "RISC-V International"
    },
    "url": "https://riscv.org/wp-content/uploads/2026/01/RISC-V-Annual-Report-2025.pdf",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "2026-01 发布的年报：称 RISE 项目 2025 年在 Go、Java、主要工具链与发行版的 CI 等上游软件工作上投入并取得成果；为联盟自报。",
      "en": "Annual report published January 2026: says the RISE project invested in and delivered upstream software work in 2025 on Go, Java and CI for major toolchains and distributions. An alliance self-report."
    }
  },
  "rad-oss-chipsju": {
    "title": {
      "zh": "RISC-V 汽车硬件平台（Chips JU 2025 年征询，重点方向 1）",
      "en": "RISC V Automotive Hardware Platform (Chips JU Call 2025 IA, Focus Topic 1)"
    },
    "publisher": {
      "zh": "欧盟芯片联合计划（Chips Joint Undertaking, Chips JU）",
      "en": "Chips Joint Undertaking (Chips JU)"
    },
    "url": "https://www.chips-ju.europa.eu/_api/msdyn_richtextfiles(c3d9d971-9910-f011-9989-6045bddf2b72)/msdyn_fileblob/$value?size=full",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "欧盟 Chips JU 2025 年项目征集文本：要求面向车规 RISC-V 硬件的完整工具链（编译器、二进制工具、IDE、运行时库），鼓励软硬件协同与开源生态；属资助征集，不是产品。",
      "en": "EU Chips JU 2025 call topic text: asks for a complete toolchain (compilers, binary utilities, IDEs, runtime libraries) for automotive RISC-V hardware and encourages hardware-software co-design and open-source ecosystem work. A funding call, not a product."
    }
  },
  "rad-oss-tsmc": {
    "title": {
      "zh": "台积电亚利桑那",
      "en": "TSMC Arizona"
    },
    "publisher": {
      "zh": "台积电（TSMC）",
      "en": "TSMC"
    },
    "url": "https://www.tsmc.com/static/abouttsmcaz/index.htm",
    "kind": "A",
    "accessed": "2026-12-17",
    "note": {
      "zh": "公司官网：第一座晶圆厂 N4 制程于 2024 年第四季度进入高量产；第二座 N3 目标 2027 年下半年量产；第三座 N2/A16 目标十年末量产，均为公司计划。",
      "en": "Company website: the first fab started high-volume N4 production in Q4 2024; the second fab targets N3 volume production in H2 2027; the third targets N2/A16 by the end of the decade. All are company plans."
    }
  }
})
    RADAR_BRIEFS.push(...[
  {
    "id": "riscv",
    "tone": "teal",
    "tag": {
      "zh": "架构与生态",
      "en": "Architecture & ecosystem"
    },
    "title": {
      "zh": "RISC-V 在 MCU 与汽车电子中的真实进展",
      "en": "RISC-V in MCUs and automotive: how far has it really gone?"
    },
    "status": {
      "zh": "MCU 已出货，车规仍在爬坡",
      "en": "Shipping in MCUs; automotive still ramping"
    },
    "summary": {
      "zh": "在通用 MCU 中，RISC-V 已是实际出货的选项：乐鑫 ESP32-C6 使用 32 位 RISC-V 内核，树莓派 RP2350 与 MicroPython 也同时支持 Arm 与 RISC-V 模式。车规领域出现局部突破——紫荆半导体称其 M100 于 2025 年 12 月量产上车，用于车身控制；但国际大厂的车规 RISC-V MCU 仍处虚拟原型或路线图阶段，英飞凌 AURIX RC1 的首批硅片要到 2027 年。",
      "en": "In general-purpose MCUs, RISC-V is already a shipping option: Espressif's ESP32-C6 uses a 32-bit RISC-V core, and Raspberry Pi's RP2350 and MicroPython support both Arm and RISC-V modes. Automotive has seen a narrow breakthrough — Cercis Semiconductor says its M100 entered mass production in December 2025 for body control — but major international suppliers' automotive RISC-V MCUs are still virtual prototypes or roadmaps, with Infineon's AURIX RC1 first silicon due only in 2027."
    },
    "evidence": [
      {
        "text": {
          "zh": "通用 MCU 中 RISC-V 已是量产选项：乐鑫 ESP32-C6 是集成 Wi-Fi 6、蓝牙 5（LE）与 802.15.4（Thread/Zigbee）的 32 位 RISC-V SoC；MicroPython v1.24 同时加入对 RP2350（Arm 与 RISC-V 两种模式）和 ESP32-C6 的支持，并为 ESP32-C3/C6 启用 RISC-V 原生代码发射器。",
          "en": "In general-purpose MCUs, RISC-V is already a shipping option: Espressif's ESP32-C6 is a 32-bit RISC-V SoC with Wi-Fi 6, Bluetooth 5 (LE) and 802.15.4 (Thread/Zigbee); MicroPython v1.24 adds support for both RP2350 (in Arm and RISC-V modes) and ESP32-C6, and enables its RISC-V native code emitter on ESP32-C3/C6."
        },
        "cites": [
          "rad-riscv-espressif-c6",
          "rad-riscv-micropython"
        ]
      },
      {
        "text": {
          "zh": "车规侧已有局部突破：紫荆半导体称，由长城汽车孵化的 M100 于 2025 年 12 月 18 日量产上车，用于组合大灯、氛围灯、组合开关等车身控制；湖南省政府 2026 年 11 月报道，该公司车规芯片累计发货突破 1000 万颗（为全部车规产品口径，并非 M100 单颗，且含企业自报成分）。",
          "en": "Automotive progress is real but narrow: Cercis Semiconductor says its Great Wall Motor-incubated M100 entered mass production on 18 December 2025 for body functions such as headlamp assemblies, ambient lighting and switches. Hunan's provincial government reported in November 2026 that cumulative automotive-grade chip shipments exceeded 10 million units — across all of the company's automotive products, not M100 alone, and partly company-reported."
        },
        "cites": [
          "rad-riscv-m100",
          "rad-riscv-hunan"
        ]
      },
      {
        "text": {
          "zh": "国际大厂的车规 RISC-V 仍在样品前阶段：2025 年 3 月英飞凌展示基于 RISC-V 的汽车 MCU 虚拟原型，用于流片前软件开发；其 AURIX RC1 RISC-V 平台官网写明虚拟原型现已可用、首批 RC1 硅片预计 2027 年提供。这是路线图时间，不是已量产事实。",
          "en": "For major international suppliers, automotive RISC-V is still pre-silicon: in March 2025 Infineon showed a virtual prototype of a RISC-V automotive MCU for pre-silicon software development, and its AURIX RC1 RISC-V platform page says a virtual prototype is available now while first RC1 silicon is expected in 2027. That is a roadmap date, not a shipping fact."
        },
        "cites": [
          "rad-riscv-infineon-vp",
          "rad-riscv-aurix-rc1"
        ]
      }
    ],
    "uncertainty": {
      "zh": "“全球首款量产上车”与“车规芯片累计发货 1000 万颗”均为企业或地方政府口径，尚无独立审计；M100 用于车身控制（大灯、氛围灯、开关），并非动力、底盘或智驾主控。国际大厂的 RISC-V 汽车 MCU 仍在虚拟原型或路线图阶段，车规认证、AUTOSAR MCAL、编译器认证与长期供货能力仍待验证；RVA23 等统一配置文件面向应用处理器，并不直接覆盖 MCU。",
      "en": "Both the ‘world's first to enter mass production’ claim and the 10 million cumulative shipments are company or local-government figures without independent audit; M100 serves body functions (lights, ambient lighting, switches), not powertrain, chassis or driving control. Major suppliers' RISC-V automotive MCUs are still virtual prototypes or roadmaps, so automotive qualification, AUTOSAR MCAL, compiler qualification and long-term supply remain to be proven; profiles such as RVA23 target application processors and do not directly cover MCUs."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-riscv-espressif-c6",
      "rad-riscv-micropython",
      "rad-riscv-infineon-vp",
      "rad-riscv-aurix-rc1",
      "rad-riscv-m100",
      "rad-riscv-hunan"
    ]
  },
  {
    "id": "edge-ai",
    "tone": "violet",
    "tag": {
      "zh": "边缘智能",
      "en": "Edge intelligence"
    },
    "title": {
      "zh": "边缘 AI 与 TinyML：MCU 上的智能能做什么",
      "en": "Edge AI and TinyML: what intelligence can an MCU really run?"
    },
    "status": {
      "zh": "专用 NPU 让微型推理落地，生成式 AI 仍在早期",
      "en": "NPUs make tiny inference practical; generative AI is still early"
    },
    "summary": {
      "zh": "带 NPU 的 MCU 已经可买：ST 的 STM32N6 与瑞萨的 RA8P1 分别集成 Neural-ART 和 Ethos-U55 加速器，把关键词识别、简单视觉分类、异常检测等微型推理带到毫瓦级设备上；MLPerf Tiny v1.2（2024 年 4 月）也收录了 91 项来自多家厂商的性能结果。现实的能力边界仍是“小模型、小数据”：基准网络通常小于 100 kB，而 Transformer 或生成式模型在 MCU 上仍主要停留在厂商演示和主要客户送样阶段。",
      "en": "NPU-equipped MCUs are available now: ST's STM32N6 and Renesas' RA8P1 integrate Neural-ART and Ethos-U55 accelerators respectively, bringing tiny inference such as keyword spotting, simple vision classification and anomaly detection to milliwatt-class devices; MLPerf Tiny v1.2 (April 2024) recorded 91 performance results from multiple vendors. The practical boundary is still small models and small data: benchmark networks are typically under 100 kB, while transformers and generative models on MCUs remain largely vendor demos and lead-customer sampling."
    },
    "evidence": [
      {
        "text": {
          "zh": "ST 于 2024 年 12 月发布 STM32N6，首次集成自研 Neural-ART 加速器（约 300 个可配置 MAC、最高 600 GOPS），并称已可批量供货；ST 宣称相对典型高端 STM32 最高 600 倍机器学习性能（均为厂商口径）。",
          "en": "ST announced the STM32N6 in December 2024, its first MCU with the in-house Neural-ART accelerator (nearly 300 configurable MACs, up to 600 GOPS), and said it was available in volume; ST claims up to 600x the machine-learning performance of a typical high-end STM32. These are vendor figures."
        },
        "cites": [
          "rad-ai-stm32n6"
        ]
      },
      {
        "text": {
          "zh": "瑞萨于 2025 年 7 月发布 RA8P1：1 GHz Cortex-M85 加 250 MHz Cortex-M33，搭配 Arm Ethos-U55 NPU；厂商称其在 500 MHz 下提供 256 GOPS、CPU 超过 7300 CoreMarks，面向 CNN 与 RNN 等端侧推理。",
          "en": "Renesas announced the RA8P1 in July 2025: a 1 GHz Cortex-M85 plus a 250 MHz Cortex-M33 paired with an Arm Ethos-U55 NPU; the company says it delivers 256 GOPS at 500 MHz and more than 7300 CoreMarks from the CPU, aimed at on-device CNN and RNN inference."
        },
        "cites": [
          "rad-ai-ra8p1"
        ]
      },
      {
        "text": {
          "zh": "独立基准 MLPerf Tiny v1.2（2024 年 4 月）收到 Bosch、高通、瑞萨、ST、Syntiant 等提交的 91 项性能结果（含 18 项能耗测量）；被测的微型网络通常小于 100 kB，处理音频与视觉等传感器数据。",
          "en": "The independent MLPerf Tiny v1.2 benchmark (April 2024) received 91 performance results, including 18 energy measurements, from Bosch, Qualcomm, Renesas, ST, Syntiant and others; the tiny networks tested are typically under 100 kB and process audio and vision sensor data."
        },
        "cites": [
          "rad-ai-mlperf-tiny"
        ]
      },
      {
        "text": {
          "zh": "更大的模型仍处早期：Alif 于 2025 年 1 月发布第二代 Ensemble E4/E6/E8，集成 Arm Ethos-U85 并支持 Transformer 算子，但当时仅向主要客户提供样品；其第一代 E1/E3/E5/E7 才处于量产。",
          "en": "Larger models are still early: Alif's second-generation Ensemble E4/E6/E8, announced in January 2025, integrates Arm's Ethos-U85 and supports transformer operators, but was offered only as samples to lead customers at launch; only its first-generation E1/E3/E5/E7 was in volume production."
        },
        "cites": [
          "rad-ai-alif"
        ]
      }
    ],
    "uncertainty": {
      "zh": "厂商标称的 GOPS 与能效不能直接横向比较：MLPerf Tiny 只覆盖特定小模型与测试条件，也并非每颗新芯片都有提交。MCU 的 SRAM、Flash、功耗与散热约束决定了大模型难以直接落地；“MCU 上的生成式 AI”目前主要是厂商演示与面向主要客户的样品，尚缺独立、可复现的第三方对比；实际部署还需考虑模型量化后的精度损失、工具链锁定与长期维护。",
      "en": "Vendor GOPS and efficiency claims cannot be compared directly: MLPerf Tiny covers only specific small models and test conditions, and not every new chip has a submission. MCU SRAM, flash, power and thermal limits keep larger models out; generative AI on MCUs is mostly vendor demos and lead-customer samples without independent, reproducible third-party comparisons; deployment also involves quantisation accuracy loss, toolchain lock-in and long-term maintenance."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-ai-stm32n6",
      "rad-ai-ra8p1",
      "rad-ai-mlperf-tiny",
      "rad-ai-alif"
    ]
  },
  {
    "id": "zonal-eea",
    "tone": "amber",
    "tag": {
      "zh": "汽车电子",
      "en": "Automotive electronics"
    },
    "title": {
      "zh": "域控、区域控制与中央计算：EEA 怎样演进",
      "en": "Domain control, zone control and central computing: how is the EEA evolving?"
    },
    "status": {
      "zh": "区域架构已进入量产，但仍是混合过渡",
      "en": "Zonal designs are in production, but the transition is hybrid"
    },
    "summary": {
      "zh": "区域电子电气架构已从概念走向量产：宝马新世代首款车型 iX3 于 2025 年 10 月底投产，采用四个高性能“超级大脑”加四个区域的控制器；大众集团中国称其 CEA 区域架构随 ID. UNYX 07 于 2026 年 1 月投产，并称 ECU 数量较上一代减少约 30%。与此同时，恩智浦 S32K5 这类区域级 MCU 仍在送样阶段，区域控制器把更多功能与 I/O 合并后的可靠性、可维修性与安全论证也仍在成熟，行业会长期处于域、区与中央计算的混合状态。",
      "en": "Zonal electrical/electronic architectures have moved from concept to series production: BMW's first Neue Klasse model, the iX3, started production in late October 2025 with four high-performance ‘superbrains’ plus controllers for four zones; Volkswagen Group China says its CEA zonal architecture started production with the ID. UNYX 07 in January 2026 and that ECU count falls by around 30% versus the previous generation. Meanwhile zonal-class MCUs such as NXP's S32K5 are still sampling, and reliability, serviceability and safety cases for consolidating more functions and I/O into zone controllers are still maturing — so the industry will remain in a hybrid of domain, zone and central computing for some time."
    },
    "evidence": [
      {
        "text": {
          "zh": "宝马新世代首款量产车 iX3 于 2025 年 10 月底在德布勒森投产，2026 年 1 月开始交付。宝马称其采用四个高性能“超级大脑”加区域控制器，线束分为前、中、后、顶四个区域，较上一代少用约 600 米线束、线束重量降低约 30%（公司口径，针对线束而非整车重量）。",
          "en": "BMW's first Neue Klasse production car, the iX3, started production in Debrecen in late October 2025 and began customer deliveries in January 2026. BMW says it uses four high-performance ‘superbrains’ plus zonal controllers, splitting the harness into front, centre, rear and roof zones and cutting about 600 metres of wiring and about 30% of harness weight versus the previous generation (company figures, for the harness rather than whole-vehicle weight)."
        },
        "cites": [
          "rad-zonal-bmw",
          "rad-zonal-bmw-production"
        ]
      },
      {
        "text": {
          "zh": "大众集团中国 2026 年 1 月 28 日宣布，首个本地开发的区域电子架构 CEA 如期投产，首款车型 ID. UNYX 07 在大众安徽下线；CEA 采用高性能中央计算加区域架构、支持整车 OTA，大众称 ECU 数量较上一代减少约 30%、从概念到量产用时 18 个月（公司口径）。",
          "en": "Volkswagen Group China announced on 28 January 2026 that its first locally developed zonal electronic architecture, CEA, started production on schedule, with the first model, ID. UNYX 07, rolling off in Anhui. CEA uses high-performance central computing plus zonal architecture and supports whole-vehicle OTA; VW says ECU count is around 30% lower than the previous generation and concept-to-production took 18 months (company figures)."
        },
        "cites": [
          "rad-zonal-vw-cea"
        ]
      },
      {
        "text": {
          "zh": "零部件层在跟进：恩智浦 2025 年 3 月发布面向区域 SDV 架构的 S32K5 MCU，采用 16nm FinFET、内嵌 MRAM，Cortex 内核最高 800 MHz，集成以太网交换与 ASIL-D 隔离，并计划 2025 年第三季度向主要客户送样——这是产品路线图，不是量产装机证据。",
          "en": "The component layer is following: in March 2025 NXP announced the S32K5 MCU for zonal SDV architectures, with 16nm FinFET, embedded MRAM, Cortex cores up to 800 MHz, an integrated Ethernet switch and ASIL-D isolation, planned to sample with lead customers in Q3 2025. That is a product roadmap, not evidence of volume deployment."
        },
        "cites": [
          "rad-zonal-nxp-s32k5"
        ]
      },
      {
        "text": {
          "zh": "区域化并非没有代价：IEEE 专家（来自 Rivian 与大众集团科技）指出，把车身、座椅、热管理等功能合并进区域控制器，会带来对 eFuse 的依赖、更高 I/O 数量与更密集的 PCBA 等新的可靠性挑战；IEEE Access 2026 的 ConvIO 研究也发现，在一个真实纯电卡车项目中采用四个区域聚合器会引入额外电子硬件与工作量。",
          "en": "Zonalisation is not free: IEEE experts from Rivian and Volkswagen Group Technologies note that consolidating body, seating and thermal functions into zonal controllers brings reliance on eFuses, higher I/O counts and denser PCBAs — new reliability challenges; the IEEE Access 2026 ConvIO study also finds that using four zonal aggregators in a real battery-electric truck project introduced additional electronic hardware and associated effort."
        },
        "cites": [
          "rad-zonal-ieee-reliability",
          "rad-zonal-convio"
        ]
      }
    ],
    "uncertainty": {
      "zh": "公开信息主要来自车企与芯片厂商自报，线束减重、ECU 减数等缺少第三方核实，且不同车企的“区域”拓扑差异很大（宝马是四个超级大脑加四区，大众中国 CEA 是中央计算加区域）。区域控制器合并更多功能与 I/O 后，可靠性、可维修性、功能安全与网络安全论证仍在成熟；行业会长期处于域、区与中央计算并存的混合状态，公开的装配量或架构渗透率数据也很有限。",
      "en": "Public information comes mostly from automakers and chip vendors themselves; wiring and ECU-count savings lack third-party verification, and ‘zonal’ topologies differ widely (BMW uses four superbrains plus four zones; VW China's CEA uses central computing plus zones). As zone controllers absorb more functions and I/O, their reliability, serviceability, functional-safety and cybersecurity cases are still maturing; the industry will stay in a hybrid of domain, zone and central computing, and public data on deployment volumes or architecture penetration is scarce."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-zonal-bmw",
      "rad-zonal-bmw-production",
      "rad-zonal-vw-cea",
      "rad-zonal-nxp-s32k5",
      "rad-zonal-ieee-reliability",
      "rad-zonal-convio"
    ]
  },
  {
    "id": "adaptive-soa",
    "tone": "rose",
    "tag": {
      "zh": "AUTOSAR 与软件定义汽车",
      "en": "AUTOSAR & software-defined vehicles"
    },
    "title": {
      "zh": "AUTOSAR Adaptive、SOA 与软件定义汽车",
      "en": "AUTOSAR Adaptive, SOA and the software-defined vehicle"
    },
    "status": {
      "zh": "AP 已进入主流量产，CAPI 刚起步",
      "en": "Adaptive is in mainstream production; CAPI is just starting"
    },
    "summary": {
      "zh": "AUTOSAR Adaptive 已不再是原型技术：AUTOSAR 的 2025 年调研称其“跨越鸿沟”进入早期大众阶段，部分车企与 Tier-1 已在智驾和座舱域控制器量产；2026 年发布的 CAPI 1.0 提供了 AP 的首个通用实现（含源代码与代码生成器），公告列出 14 家车企的量产项目。面向服务的架构正与 SOAFEE 等云原生开发、虚拟化框架并行推进，但硬实时与安全关键控制仍主要依靠 Classic AUTOSAR，AP 的量产集中在高性能控制器。",
      "en": "AUTOSAR Adaptive is no longer a prototype technology: AUTOSAR's 2025 survey says it has ‘crossed the chasm’ into the early-majority phase, with some OEMs and Tier-1s in mass production in intelligent-driving and cockpit domain controllers; CAPI 1.0, released in 2026, provides the first common AP implementation, including source code and code generators, and the announcement lists production programmes at 14 OEMs. Service-oriented architecture is advancing alongside cloud-native development and virtualisation frameworks such as SOAFEE, but hard real-time and safety-critical control still relies mainly on Classic AUTOSAR, and AP production is concentrated in high-performance controllers."
    },
    "evidence": [
      {
        "text": {
          "zh": "AUTOSAR 中国 Hub 的 2025 年 AP 应用调研（2025 年 12 月发布）称，AP 已“跨越鸿沟”进入早期大众阶段：部分 OEM 与 Tier-1 已在智驾域与座舱域控制器量产部署 AP；17.46% 的受访企业计划一年内引入 AP（样本为受访企业，不是全市场统计）。",
          "en": "The 2025 AUTOSAR AP application survey by the AUTOSAR China Hub (published December 2025) says AP has ‘crossed the chasm’ into the early-majority phase: some OEMs and Tier-1s already deploy AP in mass production for intelligent-driving and cockpit domain controllers, and 17.46% of surveyed enterprises plan to introduce AP within a year (a survey sample, not whole-market statistics)."
        },
        "cites": [
          "rad-soa-ap-survey"
        ]
      },
      {
        "text": {
          "zh": "2026 年 AUTOSAR 发布 CAPI 1.0——AP 的首个通用实现，包含源代码与代码生成器；官方公告称 AP 已在奥迪、宝马、奔驰、大众、沃尔沃、小鹏、小米等 14 家车企的量产车型项目中部署（联盟自报）。",
          "en": "In 2026 AUTOSAR released CAPI 1.0 — the first common implementation of AP, with source code and code generators; the official announcement says AP is already deployed in production vehicle programmes at 14 OEMs including Audi, BMW, Mercedes-Benz, Volkswagen, Volvo, XPeng and Xiaomi (an alliance self-report)."
        },
        "cites": [
          "rad-soa-capi"
        ]
      },
      {
        "text": {
          "zh": "AUTOSAR R25-11（2025 年 11 月）同时为 Adaptive 与 Classic 两个平台引入 10 个新概念，目标是统一的 E/E 系统架构；该版本还强化了平台无关的应用接口，并把 CAPI 作为面向软件定义汽车的可认证 AP 实现来推进。",
          "en": "AUTOSAR R25-11 (November 2025) introduced 10 new concepts across both the Adaptive and Classic platforms, aiming at a unified E/E system architecture; it also strengthened platform-independent application interfaces and positioned CAPI as a certification-ready AP implementation for software-defined vehicles."
        },
        "cites": [
          "rad-soa-r25-11"
        ]
      },
      {
        "text": {
          "zh": "围绕软件定义汽车的云原生与虚拟化路线在并行推进：SOAFEE 主张用云原生开发环境与设备虚拟化实现向车的持续交付，2025 年 6 月松下汽车系统加入其指导委员会。SOAFEE 与 AUTOSAR AP 不是同一标准，更多是互补的开发与部署框架。",
          "en": "A parallel cloud-native and virtualisation track is advancing for software-defined vehicles: SOAFEE promotes a cloud-native development environment and device virtualisation for continuous delivery to the car, and Panasonic Automotive Systems joined its governing body in June 2025. SOAFEE and AUTOSAR AP are not the same standard; they are largely complementary development and deployment frameworks."
        },
        "cites": [
          "rad-soa-soafee"
        ]
      }
    ],
    "uncertainty": {
      "zh": "AUTOSAR 的调研样本来自其中国 Hub 的受访企业，CAPI 公告中的 OEM 名单也是联盟自报，二者都不能推出全市场份额。AP 的量产集中在座舱、智驾等高性能域控，硬实时与安全关键控制仍多由 Classic 平台承担；CAPI 1.0 是 2026 年才发布的第一个基线，其代码质量、长期维护与车企实际采用程度尚待观察；SOAFEE 与 AP 的集成也仍处早期。",
      "en": "The AUTOSAR survey sample comes from enterprises surveyed by its China Hub, and the OEM list in the CAPI announcement is an alliance self-report; neither supports whole-market share claims. AP production is concentrated in high-performance controllers such as cockpit and driving domains, while hard real-time and safety-critical control mostly stays on Classic; CAPI 1.0 is the first baseline, released only in 2026, so its code quality, long-term maintenance and real OEM adoption remain to be seen; SOAFEE–AP integration is also early."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-soa-ap-survey",
      "rad-soa-capi",
      "rad-soa-r25-11",
      "rad-soa-soafee"
    ]
  },
  {
    "id": "safety-security",
    "tone": "lime",
    "tag": {
      "zh": "安全与合规",
      "en": "Safety & compliance"
    },
    "title": {
      "zh": "功能安全与网络安全：法规如何改变开发流程",
      "en": "Functional safety and cybersecurity: how regulation is changing development"
    },
    "status": {
      "zh": "法规已成为市场准入条件，而非建议",
      "en": "Regulation is now a gate to market, not guidance"
    },
    "summary": {
      "zh": "到 2026 年，网络安全已成为车辆市场准入条件：UN R155/R156 已在欧盟分阶段强制实施（R155 对既有车型自 2024 年 7 月起适用，R156 的软件更新要求亦已分阶段落地），中国的 GB 44495/44496 于 2026 年 1 月 1 日实施，欧盟《网络弹性法案》的漏洞与事件报告义务于 2026 年 9 月 11 日起适用于范围内的数字产品。开发流程随之从一次性渗透测试转向全生命周期、可审核的体系——CSMS/SUMS、威胁分析与风险评估、供应商合同条款和量产后的持续监控与报告；但经型式批准的整车走 UN R155/R156 路线，被 CRA 排除。",
      "en": "By 2026 cybersecurity has become a market-access condition for vehicles: UN R155/R156 are being phased in as mandatory EU requirements (R155 has applied to existing vehicle types since July 2024, and R156's software-update requirements are also being phased in), China's GB 44495/44496 took effect on 1 January 2026, and the EU Cyber Resilience Act's vulnerability and incident reporting duties apply from 11 September 2026 to in-scope digital products. Development is shifting from one-off penetration testing to an auditable lifecycle system — CSMS/SUMS, threat analysis and risk assessment, supplier contract terms, and continuous monitoring and reporting after launch. Type-approved vehicles, however, follow the UN R155/R156 route and are carved out of the CRA."
    },
    "evidence": [
      {
        "text": {
          "zh": "监管机构说明：UN R155（网络安全管理系统 CSMS）对新车型自 2022 年 7 月起、对既有车型自 2024 年 7 月 7 日起强制，R156（软件更新管理系统 SUMS）的软件更新要求也自 2022 年起分阶段适用，2024 年 7 月扩展至新整车，2026 年 7 月再覆盖新完整车辆；二者以审核方式评估管理体系和利益相关方访谈，只有整车厂能获 R155 认证，并须通过合同把安全要求传给供应商（ISO/SAE 21434 第 7 章“分布式网络安全活动”可支撑）。",
          "en": "Regulator guidance: UN R155 (cybersecurity management system, CSMS) has been mandatory for new vehicle types since July 2022 and for existing types since 7 July 2024; R156 (software update management system, SUMS) requirements are also phased in from 2022, extended to new whole vehicles in July 2024 and to new complete vehicles in July 2026. Both are assessed by audit of management systems and stakeholder interviews; only vehicle manufacturers can obtain R155 approval, and they must cascade security requirements to suppliers through contracts (supported by Clause 7, distributed cybersecurity activities, of ISO/SAE 21434)."
        },
        "cites": [
          "rad-sec-vca",
          "rad-sec-iso21434"
        ]
      },
      {
        "text": {
          "zh": "中国两项强制性国家标准 GB 44495-2024《汽车整车信息安全技术要求》和 GB 44496-2024《汽车软件升级通用技术要求》均于 2024 年 8 月 23 日发布、2026 年 1 月 1 日实施：前者规定信息安全管理系统、外部连接、通信、软件升级与数据安全等要求，后者规定软件升级的管理体系与车辆要求。",
          "en": "China's two mandatory national standards, GB 44495-2024 Technical requirements for vehicle cybersecurity and GB 44496-2024 General technical requirements for software update of vehicles, were both published on 23 August 2024 and took effect on 1 January 2026: the first covers information-security management, external connections, communications, software-update security and data security; the second covers management-system and vehicle requirements for software updates."
        },
        "cites": [
          "rad-sec-gb44495",
          "rad-sec-gb44496"
        ]
      },
      {
        "text": {
          "zh": "欧盟《网络弹性法案》（CRA）于 2024 年 12 月 10 日生效，漏洞与严重事件报告义务自 2026 年 9 月 11 日起适用（24 小时预警、72 小时通报、随后提交最终报告），主要合规义务从 2027 年 12 月 11 日起适用；报告范围包括第三方组件中被实际利用的漏洞，且 2027 年 12 月前已上市的存量产品仍受报告义务约束。",
          "en": "The EU Cyber Resilience Act (CRA) entered into force on 10 December 2024; its vulnerability and severe-incident reporting duties apply from 11 September 2026 (a 24-hour early warning, a 72-hour notification and then a final report), with the main compliance obligations from 11 December 2027. Reporting covers actively exploited vulnerabilities in third-party components, and legacy products placed on the market before December 2027 remain subject to reporting."
        },
        "cites": [
          "rad-sec-cra-ec",
          "rad-sec-cra-ncsc"
        ]
      },
      {
        "text": {
          "zh": "但 CRA 第 2(2)(c) 条排除整车：法规指引指向 2019/2144 型式批准体系及其中纳入的 UN R155/R156；被排除的是整车体系内交付的系统，同一系统若在整车体系外单独销售，仍在 CRA 范围。这意味着同一个零部件企业可能同时面对两套合规语言。",
          "en": "However, CRA Article 2(2)(c) excludes motor vehicles: the recital points to the type-approval regime of Regulation 2019/2144 and the UN R155/R156 rules it incorporates. The carve-out covers systems delivered within approved vehicles; the same systems sold separately outside that regime remain in CRA scope, so one component supplier may face two compliance vocabularies at once."
        },
        "cites": [
          "rad-sec-cra-exclusion"
        ]
      }
    ],
    "uncertainty": {
      "zh": "R155/R156 审核能否真正降低安全风险、各国监管辖区（UNECE、中国、欧盟 CRA）之间如何衔接，仍有争论；CRA 的排除取决于产品是否在型式批准体系内，单独销售的软件与部件可能仍受 CRA 约束。ISO/SAE 21434 等标准的修订、ISO 26262 下一代工作尚未定稿，合规成本与对中小供应商的影响缺乏系统数据；“通过认证”也不等于产品在整个生命周期内持续安全。",
      "en": "Whether R155/R156 audits actually reduce security risk, and how the UNECE, Chinese and EU CRA regimes fit together, remain contested. The CRA carve-out depends on whether a product sits inside the type-approval regime; software and parts sold separately may still be in scope. Revisions of standards such as ISO/SAE 21434 and the next ISO 26262 generation are not finalised, systematic data on compliance costs and effects on smaller suppliers is scarce, and passing certification does not by itself mean a product stays secure over its lifecycle."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-sec-vca",
      "rad-sec-iso21434",
      "rad-sec-gb44495",
      "rad-sec-gb44496",
      "rad-sec-cra-ec",
      "rad-sec-cra-ncsc",
      "rad-sec-cra-exclusion"
    ]
  },
  {
    "id": "matter-wireless",
    "tone": "cyan",
    "tag": {
      "zh": "连接与生态",
      "en": "Connectivity & ecosystem"
    },
    "title": {
      "zh": "Matter、Thread 与低功耗无线：碎片化是否正在收敛",
      "en": "Matter, Thread and low-power wireless: is fragmentation converging?"
    },
    "status": {
      "zh": "规范在收敛，产品与生态支持仍不齐",
      "en": "Specs are converging; product and ecosystem support still uneven"
    },
    "summary": {
      "zh": "Matter 与 Thread 正在收敛到共同的 IP 基础：Thread 1.4（2024 年 9 月）统一了跨生态加入既有网络、借助 Wi-Fi/以太网的 Thread-over-Infrastructure 与云端标准路径，Matter 1.4 引入可认证的 Home Router & Access Point（集成 Wi-Fi AP 与 Thread 边界路由器）和增强多管理。Matter 1.5（2025 年 11 月）又把摄像头、关闭类设备、土壤传感器与电价数据纳入标准，1.5.1（2026 年 3 月）改进了摄像头多流与录制。规范、SDK 与认证已经落地，但生态平台的支持从 2025 年底才开始，Matter 控制器实现之间的差异也带来新的安全与互操作问题。",
      "en": "Matter and Thread are converging on a common IP foundation: Thread 1.4 (September 2024) standardised joining an existing network across ecosystems, Thread-over-Infrastructure using Wi-Fi/Ethernet and a standard cloud path, while Matter 1.4 introduced certifiable Home Routers and Access Points (a Wi-Fi AP plus Thread Border Router) and Enhanced Multi-Admin. Matter 1.5 (November 2025) added cameras, closures, soil sensors and tariff data to the standard, and 1.5.1 (March 2026) refined camera multi-streaming and recording. Specs, SDKs and certification are in place, but ecosystem support only began arriving in late 2025, and differences among Matter controller implementations raise new security and interoperability questions."
    },
    "evidence": [
      {
        "text": {
          "zh": "Thread 1.4（2024-09-04）与 Matter 1.4（2024-11-07）从网络与设备两侧对接：Thread 1.4 统一跨生态加入既有网络、基于 Wi-Fi/以太网的 Thread-over-Infrastructure、云端标准路径、批量调试与网络诊断；Matter 1.4 引入可认证的 Home Router & Access Point（集成 Wi-Fi AP 与 Thread 边界路由器）和 Enhanced Multi-Admin（可选体验），并新增光伏、电池、热泵、热水器等能源设备类型。",
          "en": "Thread 1.4 (4 September 2024) and Matter 1.4 (7 November 2024) interlock from the network and device sides: Thread 1.4 standardises joining an existing network across ecosystems, Thread-over-Infrastructure over Wi-Fi/Ethernet, a standard cloud path, commissioning at scale and diagnostics; Matter 1.4 adds certifiable Home Routers and Access Points (Wi-Fi AP plus Thread Border Router), Enhanced Multi-Admin as an optional experience, and energy device types such as solar, batteries, heat pumps and water heaters."
        },
        "cites": [
          "rad-matter-thread14",
          "rad-matter-csa14"
        ]
      },
      {
        "text": {
          "zh": "Matter 1.5（2025-11-20）新增摄像头（WebRTC 实时音视频、STUN/TURN 本地或远程、多流、云台、隐私区、本地或云存储）、关闭类设备、土壤传感器、电价与碳强度数据以及 TCP 大消息；2026-03-31 的 1.5.1 又加入多流音视频、HEIC 快照、HLS/DASH 录制上传，并改进了门铃、提示器与对讲设备。",
          "en": "Matter 1.5 (20 November 2025) adds cameras (WebRTC live audio and video, STUN/TURN local or remote access, multi-stream, pan-tilt-zoom, privacy zones, local or cloud storage), closures, soil sensors, tariff and carbon-intensity data, and large-message TCP transport; 1.5.1 on 31 March 2026 further adds multi-stream audio and video, HEIC snapshots and HLS/DASH recording upload, and improves doorbells, chimes and intercoms."
        },
        "cites": [
          "rad-matter-csa15",
          "rad-matter-csa151"
        ]
      },
      {
        "text": {
          "zh": "产品与认证在跟进：乐鑫 ESP32-C6 于 2025 年 1 月 24 日宣布通过 Thread 1.4 互操作认证（经 Thread Group 授权实验室测试）；三星于 2025 年 12 月宣布 SmartThings 支持 Matter 1.5，并称自己是首个支持 Matter 摄像头标准的平台（“首个”为公司口径）。",
          "en": "Products and certification are following: Espressif announced on 24 January 2025 that the ESP32-C6 passed Thread 1.4 interoperability certification (tested by a Thread Group authorised laboratory); in December 2025 Samsung announced that SmartThings supports Matter 1.5 and described itself as the first platform to support Matter cameras (‘first’ is the company's claim)."
        },
        "cites": [
          "rad-matter-espressif-cert",
          "rad-matter-samsung"
        ]
      },
      {
        "text": {
          "zh": "“控制器”仍是短板：2026 年的 IEEE 论文《Chaos of Functionalities》研究了不同厂商 Matter 控制器实现中的安全缺陷，说明协议统一并不等于实现一致；此外，Matter 1.4 把 Enhanced Multi-Admin 定义为可选体验，平台支持程度并不相同。",
          "en": "Controllers remain a weak link: a 2026 IEEE paper, ‘Chaos of Functionalities’, studies security flaws across Matter controller implementations from different vendors, showing that a common protocol does not mean identical implementations; Matter 1.4 also defines Enhanced Multi-Admin as an optional experience, so platform support varies."
        },
        "cites": [
          "rad-matter-ieee-controllers",
          "rad-matter-csa14"
        ]
      }
    ],
    "uncertainty": {
      "zh": "规范收敛不等于体验一致：Matter 1.5 的摄像头、能源管理等是新增能力，生态平台与存量设备的采用会滞后，许多功能为可选或依赖厂商扩展。Thread 多边界路由器与多管理（Multi-Admin）在真实家庭网络中的稳定性仍待大规模验证；Matter 控制器实现差异已有安全研究提示；认证通过也不保证每个平台的所有功能都可用，更不意味着 Zigbee、KNX 等既有生态会立即退出。",
      "en": "Converging specs do not guarantee a uniform experience: Matter 1.5 camera and energy features are new, ecosystem and installed-device adoption will lag, and many capabilities are optional or rely on vendor extensions. The stability of multi-border-router Thread networks and Multi-Admin in real homes still needs large-scale validation; security research already flags differences among Matter controller implementations; certification does not guarantee every feature works on every platform, nor that existing ecosystems such as Zigbee or KNX will disappear soon."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-matter-thread14",
      "rad-matter-csa14",
      "rad-matter-csa15",
      "rad-matter-csa151",
      "rad-matter-espressif-cert",
      "rad-matter-samsung",
      "rad-matter-ieee-controllers"
    ]
  },
  {
    "id": "open-source",
    "tone": "blue",
    "tag": {
      "zh": "开源与供应链",
      "en": "Open source & supply chain"
    },
    "title": {
      "zh": "开源芯片、开源工具链与供应链重构",
      "en": "Open-source chips, open toolchains and the reshaping of supply chains"
    },
    "status": {
      "zh": "开源芯片已在安全小品类商用，EDA 与制造仍受约束",
      "en": "Open silicon ships in security niches; EDA and manufacturing remain constrained"
    },
    "summary": {
      "zh": "开源芯片已从原型走到商用产品，但集中在安全根信任这一小品类：Google 称 OpenTitan 于 2025 年 2 月开始生产级制造，2026 年 3 月已随市售 Chromebook 出货。RVA23（2024 年 10 月获批）为 64 位 RISC-V 应用处理器统一了软件目标，欧盟 Chips JU 与 OpenROAD 等项目在补开源 EDA 和车规工具链，但多属资助项目或项目自报成果。制造地理也在调整：台积电亚利桑那第一座厂 2024 年第四季度进入 N4 高量产，N3 要到 2027 年下半年，先进产能仍高度集中。",
      "en": "Open-source chips have moved from prototypes to commercial products, but only in a narrow niche — security roots of trust: Google says OpenTitan began production fabrication in February 2025 and by March 2026 was shipping in commercially available Chromebooks. RVA23 (ratified October 2024) gives 64-bit RISC-V application processors a common software target, and EU Chips JU and OpenROAD are among efforts to fill in open EDA and automotive toolchains, though many are funded projects or self-reported results. Manufacturing geography is also shifting: TSMC's first Arizona fab entered high-volume N4 production in Q4 2024, while N3 is targeted for H2 2027, so leading-edge capacity remains highly concentrated."
    },
    "evidence": [
      {
        "text": {
          "zh": "OpenTitan 从流片走到出货：Google 于 2025 年 2 月 6 日宣布由 Nuvoton 开始生产级硅片制造，2026 年 3 月 4 日又宣布 OpenTitan 已用于市售 Chromebook（首颗由 Nuvoton 生产）。Google 称其为首个支持 SLH-DSA 后量子安全启动的商业化开源 RoT、功能与代码覆盖率均超 90%、有 275 名以上贡献者（均为项目自报）；它是安全根信任，不是通用 CPU。",
          "en": "OpenTitan has gone from fabrication to shipping: on 6 February 2025 Google announced that Nuvoton had begun production-grade fabrication, and on 4 March 2026 that OpenTitan was shipping in commercially available Chromebooks (first part made by Nuvoton). Google describes it as the first commercially available open-source RoT supporting SLH-DSA post-quantum secure boot, with functional and code coverage above 90% and 275+ contributors (project self-reported). It is a security root of trust, not a general-purpose CPU."
        },
        "cites": [
          "rad-oss-opentitan",
          "rad-oss-opentitan-2025"
        ]
      },
      {
        "text": {
          "zh": "标准与软件在补课：RVA23 于 2024 年 10 月 21 日获批，为运行富操作系统的 64 位 RISC-V 应用处理器规定必选与可选扩展（向量与虚拟化扩展为必选），给编译器、操作系统与发行版一个共同目标；RISC-V 国际 2025 年报称 RISE 项目同年在 Go、Java、主要工具链与发行版的持续集成等上游软件工作上投入并取得成果（联盟自报）。",
          "en": "Standards and software are catching up: RVA23, ratified on 21 October 2024, defines mandatory and optional extensions for 64-bit RISC-V application processors running rich operating systems (Vector and hypervisor extensions are mandatory), giving compilers, OSes and distributions a common target; RISC-V International's 2025 annual report says the RISE project invested in and delivered upstream work in 2025 on Go, Java and CI for major toolchains and distributions (alliance self-report)."
        },
        "cites": [
          "rad-oss-rva23",
          "rad-oss-riscv-annual"
        ]
      },
      {
        "text": {
          "zh": "开源 EDA 与公共资金仍在爬坡：OpenROAD 项目自述 2025 年在 CTS、QoR、可扩展性等方面取得进展，称约 90% 的设计时序 QoR 持平或更好（项目自选基准）；欧盟 Chips JU 在 2025 年征集“RISC-V 汽车硬件平台”，要求包含编译器、二进制工具、IDE、运行时库的完整工具链并鼓励软硬件协同与开源生态——这是研发资助项目，不是量产产品。",
          "en": "Open EDA and public funding are still climbing: OpenROAD's own 2025 review reports progress on CTS, QoR and extensibility, claiming equal or better timing QoR on about 90% of designs (its own benchmarks); the EU's Chips JU 2025 call sought a ‘RISC-V automotive hardware platform’ with a complete toolchain including compilers, binary utilities, IDEs and runtime libraries, encouraging hardware-software co-design and open-source ecosystem work. These are funded R&D projects, not shipping products."
        },
        "cites": [
          "rad-oss-openroad",
          "rad-oss-chipsju"
        ]
      },
      {
        "text": {
          "zh": "制造地理在调整但速度有限：台积电官网称亚利桑那第一座晶圆厂 N4 制程已于 2024 年第四季度进入高量产，第二座 N3 晶圆厂目标 2027 年下半年量产，第三座 N2/A16 晶圆厂目标十年末量产。先进产能仍集中在少数地点，新厂需要多年爬坡，地理多元化目前更多是既定计划而非已完成的重构。",
          "en": "The geography of manufacturing is shifting, but slowly: TSMC's website says the first Arizona fab entered high-volume N4 production in Q4 2024, the second targets N3 volume production in H2 2027, and a third targets N2/A16 by the end of the decade. Leading-edge capacity remains concentrated in a few locations and new fabs take years to ramp, so geographic diversification is still mostly a set of plans rather than a completed restructuring."
        },
        "cites": [
          "rad-oss-tsmc"
        ]
      }
    ],
    "uncertainty": {
      "zh": "OpenTitan 的商用落地集中在安全根信任这一小品类，“开源”也不等于整个流程免费或完全开放：流片、验证、EDA 与 IP 仍依赖商业伙伴，覆盖率和贡献者数据是项目自报。OpenROAD 成绩多基于项目自选基准，先进节点上的 PPA 与商业工具仍有差距；Chips JU 属于资助征集，不能当作既有产品。台积电亚利桑那的 N3 等时间表仍可能延期，先进制程产能是否真正分散、开源 EDA 能否支撑先进节点，都还缺乏长期证据。",
      "en": "OpenTitan's commercial footprint is limited to the security root-of-trust niche, and ‘open source’ does not mean the whole flow is free or fully open: tape-out, verification, EDA and IP still rely on commercial partners, and coverage and contributor figures are self-reported. OpenROAD's results rest largely on its own benchmarks, and gaps remain versus commercial tools at advanced nodes; Chips JU items are funding calls, not existing products. TSMC Arizona's N3 and later timelines may still slip, and both genuine diversification of leading-edge capacity and open EDA's ability to support advanced nodes lack long-term evidence."
    },
    "updated": "2026-12-17",
    "sources": [
      "rad-oss-opentitan",
      "rad-oss-opentitan-2025",
      "rad-oss-rva23",
      "rad-oss-riscv-annual",
      "rad-oss-openroad",
      "rad-oss-chipsju",
      "rad-oss-tsmc"
    ]
  }
])
    Object.assign(RADAR_META, {
  "verifiedAt": "2026-12-17"
})
    // __EXTRA_RESEARCH_END__

    // __CODE_EXAMPLES_BEGIN__
    const CODE_EXAMPLES = {
  "gpio-interrupt-timer": {
    "title": {
      "zh": "GPIO、中断、定时器与 DMA：C 语言示例",
      "en": "GPIO, interrupts, timers, and DMA: C examples"
    },
    "intro": {
      "zh": "以下示例使用 STM32F4 系列与 STM32 HAL 库，假设 LED 接 PA5（高电平点亮）、按键接 PB0 到 GND（内部上拉）。换一块板子时，替换引脚宏与时钟配置即可。重点是看清每个机制里 CPU 在做什么、硬件在做什么。",
      "en": "These examples use an STM32F4 with the STM32 HAL library. They assume an LED on PA5 (active high) and a button from PB0 to ground with an internal pull-up. For another board, change the pin macros and clock setup. The point is to see what the CPU does and what the hardware does in each mechanism."
    },
    "caution": {
      "zh": "示例用于理解机制，不是可直接量产的完整工程。实际产品还要处理时钟初始化、按键去抖、超时、错误恢复与功耗。不同 STM32 系列的 HAL 细节可能略有差异，请以所用芯片的 HAL 与参考手册为准。",
      "en": "These examples explain mechanisms; they are not a production-ready project. Real products still need clock setup, debouncing, timeouts, error recovery, and power considerations. HAL details vary across STM32 families; check the HAL and reference manual for your part."
    },
    "examples": [
      {
        "id": "gpio-poll",
        "label": {
          "zh": "GPIO 轮询",
          "en": "GPIO polling"
        },
        "title": {
          "zh": "GPIO 输出与输入：按键控制 LED",
          "en": "GPIO output and input: button controls an LED"
        },
        "summary": {
          "zh": "先把 PA5 配成推挽输出、PB0 配成上拉输入，再在主循环里不断读取按键并写 LED。结构最简单，代价是 CPU 一直在检查。",
          "en": "Configure PA5 as a push-pull output and PB0 as a pull-up input, then keep reading the button and writing the LED in the main loop. It is the simplest structure; the cost is that the CPU keeps checking."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\n// 接线假设：LED 接 PA5（高电平点亮），按键接 PB0 到 GND（内部上拉）\n#define LED_PORT     GPIOA\n#define LED_PIN      GPIO_PIN_5\n#define BUTTON_PORT  GPIOB\n#define BUTTON_PIN   GPIO_PIN_0\n\nstatic void gpio_init(void)\n{\n    GPIO_InitTypeDef init = {0};\n\n    __HAL_RCC_GPIOA_CLK_ENABLE();\n    __HAL_RCC_GPIOB_CLK_ENABLE();\n\n    // LED：推挽输出，初始点亮\n    HAL_GPIO_WritePin(LED_PORT, LED_PIN, GPIO_PIN_SET);\n    init.Pin = LED_PIN;\n    init.Mode = GPIO_MODE_OUTPUT_PP;\n    init.Pull = GPIO_NOPULL;\n    init.Speed = GPIO_SPEED_FREQ_LOW;\n    HAL_GPIO_Init(LED_PORT, &init);\n\n    // 按键：输入 + 内部上拉，按下读到低电平\n    init.Pin = BUTTON_PIN;\n    init.Mode = GPIO_MODE_INPUT;\n    init.Pull = GPIO_PULLUP;\n    HAL_GPIO_Init(BUTTON_PORT, &init);\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();   // 由 CubeMX 或板级代码提供\n    gpio_init();\n\n    for (;;) {\n        int pressed = (HAL_GPIO_ReadPin(BUTTON_PORT, BUTTON_PIN) == GPIO_PIN_RESET);\n        HAL_GPIO_WritePin(LED_PORT, LED_PIN, pressed ? GPIO_PIN_SET : GPIO_PIN_RESET);\n    }\n}",
        "notes": [
          {
            "zh": "推挽输出（GPIO_MODE_OUTPUT_PP）既能主动输出高电平，也能主动输出低电平；开漏输出则需要外部上拉。",
            "en": "Push-pull output (GPIO_MODE_OUTPUT_PP) actively drives both high and low; open-drain needs an external pull-up."
          },
          {
            "zh": "上拉输入在按键未按下时读到高电平；按键接地后读到低电平。所以示例里用 GPIO_PIN_RESET 判断“按下”。",
            "en": "A pull-up input reads high while the button is open; pressing it to ground reads low, which is why the example tests for GPIO_PIN_RESET."
          }
        ]
      },
      {
        "id": "exti-button",
        "label": {
          "zh": "EXTI 中断",
          "en": "EXTI interrupt"
        },
        "title": {
          "zh": "外部中断：按键只在按下时触发一次",
          "en": "External interrupt: the button triggers on a falling edge"
        },
        "summary": {
          "zh": "把 PB0 配成下降沿触发 EXTI0。中断服务函数只清标志，真正的 LED 翻转留给主循环，这样中断很短。",
          "en": "Configure PB0 as a falling-edge EXTI0 source. The interrupt handler only sets a flag; the LED toggle happens in the main loop so the interrupt stays short."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\n#define LED_PORT     GPIOA\n#define LED_PIN      GPIO_PIN_5\n#define BUTTON_PORT  GPIOB\n#define BUTTON_PIN   GPIO_PIN_0\n\nstatic volatile uint8_t toggle_request = 0;\n\nstatic void led_init(void)\n{\n    GPIO_InitTypeDef init = {0};\n    __HAL_RCC_GPIOA_CLK_ENABLE();\n\n    HAL_GPIO_WritePin(LED_PORT, LED_PIN, GPIO_PIN_RESET);\n    init.Pin = LED_PIN;\n    init.Mode = GPIO_MODE_OUTPUT_PP;\n    init.Pull = GPIO_NOPULL;\n    init.Speed = GPIO_SPEED_FREQ_LOW;\n    HAL_GPIO_Init(LED_PORT, &init);\n}\n\nstatic void button_exti_init(void)\n{\n    GPIO_InitTypeDef init = {0};\n    __HAL_RCC_GPIOB_CLK_ENABLE();\n\n    init.Pin = BUTTON_PIN;\n    init.Mode = GPIO_MODE_IT_FALLING;   // 按下：高 -> 低\n    init.Pull = GPIO_PULLUP;\n    HAL_GPIO_Init(BUTTON_PORT, &init);\n\n    HAL_NVIC_SetPriority(EXTI0_IRQn, 5, 0);\n    HAL_NVIC_EnableIRQ(EXTI0_IRQn);\n}\n\nvoid HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin)\n{\n    if (GPIO_Pin == BUTTON_PIN) {\n        toggle_request = 1;   // 中断里只置标志\n    }\n}\n\nvoid EXTI0_IRQHandler(void)\n{\n    HAL_GPIO_EXTI_IRQHandler(BUTTON_PIN);\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    led_init();\n    button_exti_init();\n\n    for (;;) {\n        if (toggle_request) {\n            toggle_request = 0;\n            HAL_GPIO_TogglePin(LED_PORT, LED_PIN);\n        }\n        // 主循环可以继续做其他工作\n    }\n}",
        "notes": [
          {
            "zh": "中断服务函数要短：不要在 HAL_GPIO_EXTI_Callback 里调用 HAL_Delay、等锁或做长计算，否则会阻塞其他中断与任务。",
            "en": "Keep the interrupt short: do not call HAL_Delay, wait on locks, or do long work inside HAL_GPIO_EXTI_Callback, or you can block other interrupts and tasks."
          },
          {
            "zh": "机械按键会抖动，可能产生多次下降沿。这里只演示机制；实际项目常用软件计时、外部 RC 或定时器轮询消抖。",
            "en": "Mechanical buttons bounce and can create several falling edges. This only shows the mechanism; real projects debounce with a timer, software timing, or an RC filter."
          }
        ]
      },
      {
        "id": "timer-interrupt",
        "label": {
          "zh": "定时器中断",
          "en": "Timer interrupt"
        },
        "title": {
          "zh": "定时器更新中断：让硬件负责 1 秒节拍",
          "en": "Timer update interrupt: let hardware generate a 1-second tick"
        },
        "summary": {
          "zh": "TIM3 按 PSC 与 ARR 分频，每秒产生一次更新中断；中断回调翻转 LED。CPU 不再用空循环数时间。",
          "en": "TIM3 divides its clock with PSC and ARR to raise an update interrupt once per second; the callback toggles the LED. The CPU no longer burns cycles counting time."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\n#define LED_PORT  GPIOA\n#define LED_PIN   GPIO_PIN_5\n\nstatic TIM_HandleTypeDef htim3;\n\nstatic void led_init(void)\n{\n    GPIO_InitTypeDef init = {0};\n    __HAL_RCC_GPIOA_CLK_ENABLE();\n\n    HAL_GPIO_WritePin(LED_PORT, LED_PIN, GPIO_PIN_RESET);\n    init.Pin = LED_PIN;\n    init.Mode = GPIO_MODE_OUTPUT_PP;\n    init.Pull = GPIO_NOPULL;\n    init.Speed = GPIO_SPEED_FREQ_LOW;\n    HAL_GPIO_Init(LED_PORT, &init);\n}\n\nstatic void timer3_init_1hz(void)\n{\n    __HAL_RCC_TIM3_CLK_ENABLE();\n\n    htim3.Instance = TIM3;\n    htim3.Init.Prescaler = 8400 - 1;      // 84 MHz / 8400 = 10 kHz\n    htim3.Init.CounterMode = TIM_COUNTERMODE_UP;\n    htim3.Init.Period = 10000 - 1;        // 10 kHz / 10000 = 1 Hz\n    htim3.Init.ClockDivision = TIM_CLOCKDIVISION_DIV1;\n    htim3.Init.AutoReloadPreload = TIM_AUTORELOAD_PRELOAD_ENABLE;\n    if (HAL_TIM_Base_Init(&htim3) != HAL_OK) {\n        Error_Handler();\n    }\n\n    HAL_NVIC_SetPriority(TIM3_IRQn, 5, 0);\n    HAL_NVIC_EnableIRQ(TIM3_IRQn);\n}\n\nvoid TIM3_IRQHandler(void)\n{\n    HAL_TIM_IRQHandler(&htim3);\n}\n\nvoid HAL_TIM_PeriodElapsedCallback(TIM_HandleTypeDef *htim)\n{\n    if (htim->Instance == TIM3) {\n        HAL_GPIO_TogglePin(LED_PORT, LED_PIN);\n    }\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    led_init();\n    timer3_init_1hz();\n\n    if (HAL_TIM_Base_Start_IT(&htim3) != HAL_OK) {\n        Error_Handler();\n    }\n\n    for (;;) {\n        // 主循环无需翻转 LED，定时器中断每秒执行一次\n    }\n}",
        "notes": [
          {
            "zh": "PSC 与 ARR 的值取决于定时器输入时钟。这里按 84 MHz 估算（STM32F407 常见配置）；时钟树改了就要重新计算，否则周期不是 1 秒。",
            "en": "PSC and ARR depend on the timer input clock. This assumes 84 MHz (a common STM32F407 setup); if your clock tree differs, recompute them or the period will not be one second."
          },
          {
            "zh": "定时器中断把“等待时间”交给硬件计数；CPU 可以做别的事。周期很长或需要一次性的精确定时，才需要考虑更深的低功耗模式或其他定时器配置。",
            "en": "The timer hardware does the waiting; the CPU can do other work. For long or one-shot timing, think about low-power modes and other timer configurations."
          }
        ]
      },
      {
        "id": "dma-uart",
        "label": {
          "zh": "DMA 发送",
          "en": "DMA transmit"
        },
        "title": {
          "zh": "DMA + UART：让外设自己搬运字节",
          "en": "DMA + UART: let hardware move the bytes"
        },
        "summary": {
          "zh": "HAL_UART_Transmit_DMA 发起一次串口 DMA 发送，CPU 立即返回；每传完一个字节，由 DMA 与 USART 协作，完成后再通过回调通知。",
          "en": "HAL_UART_Transmit_DMA starts a UART DMA transfer and returns to the CPU immediately; DMA and the USART move the bytes, then a callback reports completion."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\nextern UART_HandleTypeDef huart2;\n\nstatic uint8_t message[] = \"DMA sends this text while the CPU keeps working.\\r\\n\";\nstatic volatile uint8_t tx_done = 0;\n\nvoid HAL_UART_TxCpltCallback(UART_HandleTypeDef *huart)\n{\n    if (huart->Instance == USART2) {\n        tx_done = 1;\n    }\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    MX_GPIO_Init();\n    MX_DMA_Init();         // DMA 控制器要在使用它的外设之前初始化\n    MX_USART2_UART_Init(); // CubeMX 中为 USART2_TX 启用 DMA\n\n    if (HAL_UART_Transmit_DMA(&huart2, message,\n                              (uint16_t)(sizeof(message) - 1)) != HAL_OK) {\n        Error_Handler();\n    }\n\n    for (;;) {\n        if (tx_done) {\n            tx_done = 0;\n            // 发送完成：可以准备下一帧\n        }\n    }\n}",
        "notes": [
          {
            "zh": "DMA 只是“搬运工”：源地址、目的地址、长度和方向要配置正确；它不会自动判断数据是否过期。发送缓冲区在传输完成前不能被改写。",
            "en": "DMA only moves data: source, destination, length, and direction must be configured correctly; it does not validate stale data. Do not modify the transmit buffer before the transfer completes."
          },
          {
            "zh": "不同 STM32 的 USART 与 DMA 流/通道映射不同；示例假设 CubeMX 已生成 USART2 的 TX DMA 配置。HAL_UART_Transmit_DMA 返回 HAL_OK 只表示启动成功，不代表已经发完。",
            "en": "USART and DMA stream/channel mappings vary by STM32 family; the example assumes CubeMX has configured USART2 TX DMA. HAL_UART_Transmit_DMA returning HAL_OK means the transfer started, not that it finished."
          }
        ]
      }
    ]
  },
  "analog-power-clock": {
    "title": {
      "zh": "ADC 与低功耗：C 语言示例",
      "en": "ADC and low power: C examples"
    },
    "intro": {
      "zh": "这组示例仍以 STM32 HAL 为例：一个展示 ADC 单次转换与简单的滑动平均，另一个展示 SLEEP 模式与外部中断唤醒。时钟与电源配置在不同 STM32 型号上差异很大，请结合 CubeMX 生成的初始化代码阅读。",
      "en": "These examples also target STM32 HAL: one shows a single ADC conversion with a simple moving average, and the other shows SLEEP mode woken by an external interrupt. Clock and power configuration varies across STM32 families; read them together with your CubeMX initialization code."
    },
    "caution": {
      "zh": "示例展示最小机制，不代表高精度测量方案。实际 ADC 精度受参考电压、采样时间、输入阻抗与噪声影响；低功耗数值必须在具体芯片与板卡上测量，不能直接照搬本示例的睡眠电流。",
      "en": "These examples show a minimal mechanism, not a precision measurement design. ADC accuracy depends on the reference, sample time, source impedance, and noise; power figures must be measured on your specific part and board rather than inferred from this example."
    },
    "examples": [
      {
        "id": "adc-average",
        "label": {
          "zh": "ADC 单次转换",
          "en": "ADC single conversion"
        },
        "title": {
          "zh": "ADC 轮询采样 + 8 点滑动平均",
          "en": "Polled ADC sample + 8-point moving average"
        },
        "summary": {
          "zh": "HAL_ADC_Start 发起一次转换，HAL_ADC_PollForConversion 等待完成，HAL_ADC_GetValue 读取原始码值；再用一个环形数组做简单平均，降低随机噪声。",
          "en": "HAL_ADC_Start begins one conversion, HAL_ADC_PollForConversion waits for it, and HAL_ADC_GetValue reads the raw code; a small ring buffer then averages the last eight samples to reduce random noise."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n#include <stdint.h>\n\n#define ADC_SAMPLES 8\n\nADC_HandleTypeDef hadc1;\nstatic uint16_t samples[ADC_SAMPLES];\nstatic uint8_t sample_index = 0;\n\nstatic uint16_t adc_read_filtered(void)\n{\n    if (HAL_ADC_Start(&hadc1) != HAL_OK) {\n        Error_Handler();\n    }\n    if (HAL_ADC_PollForConversion(&hadc1, 10) != HAL_OK) {\n        HAL_ADC_Stop(&hadc1);\n        Error_Handler();\n    }\n\n    uint16_t raw = (uint16_t)HAL_ADC_GetValue(&hadc1);\n    HAL_ADC_Stop(&hadc1);\n\n    samples[sample_index] = raw;\n    sample_index = (uint8_t)((sample_index + 1u) % ADC_SAMPLES);\n\n    uint32_t sum = 0;\n    for (uint32_t i = 0; i < ADC_SAMPLES; i++) {\n        sum += samples[i];\n    }\n    return (uint16_t)(sum / ADC_SAMPLES);\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    MX_GPIO_Init();\n    MX_ADC1_Init();  // CubeMX 生成的 ADC1 初始化\n\n    for (;;) {\n        uint16_t value = adc_read_filtered();\n        (void)value; // 这里可以把 value 用于控制或通信\n    }\n}",
        "notes": [
          {
            "zh": "轮询方式适合低频、单通道演示；多通道或高频采样通常用定时器触发 ADC，并用 DMA 搬走结果，避免每次让 CPU 等待。",
            "en": "Polling is fine for a low-rate single channel. Multi-channel or high-rate sampling usually triggers the ADC from a timer and moves results with DMA so the CPU does not wait each time."
          },
          {
            "zh": "原始码值到电压的换算要代入参考电压与分辨率（例如 12 位 ADC：V = raw × VREF / 4096）；未校准或参考电压不稳会带来系统误差。",
            "en": "Converting the raw code to volts needs the reference and resolution (for a 12-bit ADC, V = raw × VREF / 4096); an uncalibrated or noisy reference adds systematic error."
          }
        ]
      },
      {
        "id": "sleep-wakeup",
        "label": {
          "zh": "SLEEP 与唤醒",
          "en": "SLEEP and wake-up"
        },
        "title": {
          "zh": "进入 SLEEP 模式，等 EXTI 中断把 CPU 叫醒",
          "en": "Enter SLEEP and let an EXTI interrupt wake the CPU"
        },
        "summary": {
          "zh": "主循环处理完后进入 SLEEP，执行 WFI 等待中断；按键的 EXTI 回调只置标志。唤醒后恢复 SysTick 并处理事件。",
          "en": "After work, the main loop enters SLEEP and waits for an interrupt with WFI. The EXTI callback only sets a flag; after waking, the code resumes SysTick and handles the event."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\n#define LED_GPIO_Port GPIOA\n#define LED_Pin       GPIO_PIN_5\n#define BUTTON_Pin    GPIO_PIN_0\n\nstatic volatile uint8_t wakeup = 0;\n\nvoid HAL_GPIO_EXTI_Callback(uint16_t GPIO_Pin)\n{\n    if (GPIO_Pin == BUTTON_Pin) {\n        wakeup = 1;\n    }\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    MX_GPIO_Init(); // CubeMX：LED 输出，按键配置为 EXTI 下降沿中断\n\n    for (;;) {\n        if (!wakeup) {\n            HAL_SuspendTick();\n            HAL_PWR_EnterSLEEPMode(PWR_MAINREGULATOR_ON, PWR_SLEEPENTRY_WFI);\n            HAL_ResumeTick();\n        }\n        wakeup = 0;\n        HAL_GPIO_TogglePin(LED_GPIO_Port, LED_Pin);\n        // 主循环处理完成后再次进入 SLEEP，等待下一次 EXTI 唤醒\n    }\n}",
        "notes": [
          {
            "zh": "SLEEP 只停止 CPU 时钟，外设仍可运行；STOP/STANDBY 更深，但唤醒来源、时钟恢复与数据保持条件更严格。",
            "en": "SLEEP stops only the CPU clock while peripherals keep running; STOP and STANDBY go deeper but have stricter wake-up, clock recovery, and retention requirements."
          },
          {
            "zh": "WFI 进入睡眠后，需要配置并使能能产生中断的 EXTI 线才能醒来；NVIC 中也要允许对应 EXTI 中断。",
            "en": "After WFI, an enabled EXTI line that generates an interrupt is needed to wake; the corresponding EXTI interrupt must also be enabled in the NVIC."
          }
        ]
      }
    ]
  },
  "task-scheduling": {
    "title": {
      "zh": "FreeRTOS 任务与队列：C 语言示例",
      "en": "FreeRTOS tasks and a queue: a C example"
    },
    "intro": {
      "zh": "下面用原生 FreeRTOS API 演示两个任务：生产者定时检查按键并把事件放入队列，消费者阻塞等待队列，收到后翻转 LED。队列把“检测”与“处理”解耦，也让高优先级任务只在有工作时才运行。",
      "en": "This native FreeRTOS example uses two tasks: a producer periodically checks a button and sends an event to a queue; a consumer blocks on the queue and toggles the LED when an event arrives. The queue decouples detection from handling and lets the higher-priority task run only when there is work."
    },
    "caution": {
      "zh": "任务栈大小、优先级与节拍频率要按项目调整；示例用 256 words 的栈和 pdMS_TO_TICKS 仅作演示，没有在具体项目上做栈高水位测量。不要从 ISR 直接调用带 FromISR 后缀之外的普通队列 API。",
      "en": "Stack sizes, priorities, and tick rate are project-specific; the 256-word stacks and pdMS_TO_TICKS are illustrative and no high-water-mark measurement is included. Do not call non-FromISR queue APIs directly from an ISR."
    },
    "examples": [
      {
        "id": "tasks-queue",
        "label": {
          "zh": "任务 + 队列",
          "en": "Tasks + queue"
        },
        "title": {
          "zh": "生产者任务与消费者任务通过队列通信",
          "en": "A producer task and a consumer task communicate through a queue"
        },
        "summary": {
          "zh": "producer_task 反复检查按键，把事件放入长度为 8 的队列；consumer_task 阻塞等待，事件到来才翻转 LED。高优先级消费者只在有数据时运行。",
          "en": "producer_task checks the button and sends events to an 8-item queue; consumer_task blocks until an event arrives and then toggles the LED. The higher-priority consumer runs only when there is data."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n#include \"FreeRTOS.h\"\n#include \"task.h\"\n#include \"queue.h\"\n#include <stdint.h>\n\n#define LED_GPIO_Port    GPIOA\n#define LED_Pin          GPIO_PIN_5\n#define BUTTON_GPIO_Port GPIOB\n#define BUTTON_Pin       GPIO_PIN_0\n\nstatic QueueHandle_t button_queue;\n\nstatic int button_pressed(void)\n{\n    return HAL_GPIO_ReadPin(BUTTON_GPIO_Port, BUTTON_Pin) == GPIO_PIN_RESET;\n}\n\nstatic void producer_task(void *argument)\n{\n    (void)argument;\n    const uint32_t event = 1;\n\n    for (;;) {\n        if (button_pressed()) {\n            xQueueSend(button_queue, &event, 0);\n            vTaskDelay(pdMS_TO_TICKS(50)); // 简单限速，避免按住时刷满队列\n        }\n        vTaskDelay(pdMS_TO_TICKS(10));\n    }\n}\n\nstatic void consumer_task(void *argument)\n{\n    (void)argument;\n    uint32_t event;\n\n    for (;;) {\n        if (xQueueReceive(button_queue, &event, portMAX_DELAY) == pdTRUE) {\n            HAL_GPIO_TogglePin(LED_GPIO_Port, LED_Pin);\n        }\n    }\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    MX_GPIO_Init();\n\n    button_queue = xQueueCreate(8, sizeof(uint32_t));\n    if (button_queue == NULL) {\n        Error_Handler();\n    }\n\n    xTaskCreate(producer_task, \"button\", 256, NULL, 2, NULL);\n    xTaskCreate(consumer_task, \"led\", 256, NULL, 3, NULL);\n\n    vTaskStartScheduler();\n\n    for (;;) {\n        // 调度器正常启动后不会走到这里\n    }\n}",
        "notes": [
          {
            "zh": "xQueueReceive 的 portMAX_DELAY 让消费者在没有事件时不占 CPU；这比两个任务各自忙等更省电，也更容易看清数据流。",
            "en": "portMAX_DELAY in xQueueReceive lets the consumer sleep when there is no event; that saves power compared with two busy-waiting tasks and makes the data flow clearer."
          },
          {
            "zh": "如果要从中断里发送事件，应改用 xQueueSendFromISR，并在退出中断后按需调用 portYIELD_FROM_ISR。",
            "en": "If an ISR sends events, use xQueueSendFromISR and call portYIELD_FROM_ISR after the ISR when appropriate."
          }
        ]
      }
    ]
  },
  "low-power-reliability": {
    "title": {
      "zh": "独立看门狗：C 语言示例",
      "en": "Independent watchdog: a C example"
    },
    "intro": {
      "zh": "独立看门狗（IWDG）由独立的低速时钟驱动，程序跑飞或主循环卡死时，若没有按时“喂狗”，它会产生复位。示例按 STM32F4 的典型 LSI 约 32 kHz 估算约 1 秒超时。",
      "en": "The independent watchdog (IWDG) runs from a separate low-speed clock. If the program goes astray or the main loop stalls, it resets the chip when not refreshed in time. This STM32F4 example estimates a roughly 1-second timeout from a typical 32 kHz LSI."
    },
    "caution": {
      "zh": "LSI 频率会随温度和电压变化，IWDG 超时不是精密定时；量产项目应按器件手册留足余量，并验证复位原因、固件恢复与日志。不要把 HAL_IWDG_Refresh 放进定时器中断里无条件刷新，那样主循环卡死也会被“假喂”救回来。",
      "en": "LSI frequency varies with temperature and voltage, so the timeout is not precision timing. Production code should leave margin per the datasheet and validate reset cause, recovery, and logging. Do not refresh unconditionally from a timer ISR; that would keep a stuck main loop alive."
    },
    "examples": [
      {
        "id": "iwdg",
        "label": {
          "zh": "IWDG 看门狗",
          "en": "IWDG watchdog"
        },
        "title": {
          "zh": "初始化约 1 秒的超时，并在健康时刷新",
          "en": "Initialize a roughly 1-second timeout and refresh it when healthy"
        },
        "summary": {
          "zh": "配置 IWDG 预分频与重装载值后启动；主循环在完成关键工作后刷新。若主循环在某处卡住不再刷新，IWDG 到期会复位芯片。",
          "en": "Configure the IWDG prescaler and reload value, then start it; the main loop refreshes it after completing critical work. If the loop stalls and stops refreshing, the IWDG expires and resets the chip."
        },
        "code": "#include \"stm32f4xx_hal.h\"\n\nstatic IWDG_HandleTypeDef hiwdg;\n\nstatic void watchdog_init(void)\n{\n    hiwdg.Instance = IWDG;\n    hiwdg.Init.Prescaler = IWDG_PRESCALER_32;\n    hiwdg.Init.Reload = 1000 - 1;   // LSI≈32 kHz: 32 kHz / 32 / 1000 ≈ 1 s\n    hiwdg.Init.Window = IWDG_WINDOW_DISABLE;\n\n    if (HAL_IWDG_Init(&hiwdg) != HAL_OK) {\n        Error_Handler();\n    }\n}\n\nint main(void)\n{\n    HAL_Init();\n    SystemClock_Config();\n    MX_GPIO_Init();\n    watchdog_init();\n\n    for (;;) {\n        // 执行需要监控的主循环工作...\n        HAL_IWDG_Refresh(&hiwdg);  // 只有确认主循环健康时才刷新\n        HAL_Delay(200);\n    }\n}",
        "notes": [
          {
            "zh": "IWDG 一旦启动，通常无法通过软件关闭；调试时可在调试器中配置冻结看门狗，量产固件则需要确保在所有正常路径上都有及时刷新。",
            "en": "Once started, the IWDG normally cannot be disabled by software. During debugging you may pause it, but production firmware must ensure timely refreshes on every healthy path."
          },
          {
            "zh": "看门狗复位后要记录复位原因，并尽快恢复系统；如果每次启动都在固定位置刷新，那只能覆盖“主循环卡死”这一类故障，不能替代完整的错误处理与测试。",
            "en": "After a watchdog reset, record the reset cause and recover quickly. Refreshing at one fixed point only covers main-loop stalls; it does not replace complete error handling and testing."
          }
        ]
      }
    ]
  }
}
    // __CODE_EXAMPLES_END__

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
      'side.kicker': { zh: '0.3.0 · C 示例版', en: '0.3.0 · C examples edition' },
      'side.title': { zh: '科普内容与 C 示例已上线', en: 'Science content and C examples are live' },
      'side.text': { zh: '{published} / {total} 条词条已发布，内容持续更新中。', en: '{published} of {total} entries published, with ongoing updates.' },
      'side.link': { zh: '查看来源规范', en: 'Read the source standard' },
      'home.eyebrow': { zh: '0.3.0 · 科普内容 + C 示例', en: '0.3.0 · SCIENCE + C EXAMPLES' },
      'home.title': { zh: '把嵌入式世界，一次看懂。', en: 'Embedded systems, mapped clearly.' },
      'home.lead': { zh: '从一颗芯片、一行固件到一辆智能汽车——一个重来源、可交叉验证、持续更新的嵌入式知识库。', en: 'From a chip and a line of firmware to a connected vehicle — a source-first, cross-checked, continuously updated knowledge base for embedded systems.' },
      'home.cta': { zh: '探索知识地图', en: 'Explore the knowledge map' },
      'home.ctaAlt': { zh: '我们如何核验', en: 'How we verify' },
      'home.statCats': { zh: '知识分区', en: 'Sections' },
      'home.statTopics': { zh: '词条总数', en: 'Topics total' },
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
      'home.road1Tag': { zh: '已完成', en: 'Done' },
      'home.road1Title': { zh: '0.0.1 界面预览', en: '0.0.1 UI preview' },
      'home.road1Desc': { zh: '信息架构、导航、搜索与阅读偏好', en: 'Information architecture, navigation, search, and reading preferences' },
      'home.road2Tag': { zh: '已完成', en: 'Done' },
      'home.road2Title': { zh: '首批基础词条', en: 'First foundational entries' },
      'home.road2Desc': { zh: '38 个科普词条全部发布并附来源', en: 'All 38 science entries are published with sources' },
      'home.road3Tag': { zh: '已完成', en: 'Done' },
      'home.road3Title': { zh: '产业图谱与技术雷达', en: 'Industry map and tech radar' },
      'home.road3Desc': { zh: '16 家代表公司档案与 7 个技术雷达证据简报已发布', en: '16 representative company profiles and 7 evidence-based radar briefs are published' },
      'home.road4Tag': { zh: '暂缓', en: 'On hold' },
      'home.road4Title': { zh: '学习路径与专题', en: 'Learning paths and deep dives' },
      'home.road4Desc': { zh: '按目标串联词条，形成可执行的阅读路线', en: 'Connect entries into goal-oriented reading routes' },
      'home.disclaimer': { zh: '知识库词条均已附来源、核验记录与日期；技术雷达是阶段性的公开资料判断，请以各条目标注的核验日期为准。', en: 'Library entries carry sources, verification notes, and dates. Tech-radar items are dated interim judgments from public sources; check the verification date on each item.' },
      'home.publishedKicker': { zh: 'PUBLISHED LIBRARY', en: 'PUBLISHED LIBRARY' },
      'home.publishedTitle': { zh: '已发布词条精选', en: 'Published highlights' },
      'home.publishedDesc': { zh: '知识库已发布 {count} 条经来源核验的词条；这里展示前 6 条，全部内容可按分区浏览。', en: 'The library has {count} source-checked entries. Here are the first six; browse all of them by section.' },
      'library.eyebrow': { zh: 'KNOWLEDGE LIBRARY', en: 'KNOWLEDGE LIBRARY' },
      'library.title': { zh: '知识库', en: 'Knowledge library' },
      'library.desc': { zh: '浏览词条：已发布内容附来源、核验记录与日期；其余仍为规划中，仅展示未来版式。', en: 'Browse the entries: published ones carry sources, verification notes, and dates; the rest are planned and show only a future layout.' },
      'filter.all': { zh: '全部', en: 'All' },
      'library.topicCount': { zh: '{count} 个规划词条', en: '{count} planned topics' },
      'library.categoryCounts': { zh: '已发布 {published} · 规划 {planned}', en: '{published} published · {planned} planned' },
      'library.allPublished': { zh: '全部 {count} 条已发布', en: 'All {count} published' },
      'library.searching': { zh: '正在筛选：{query}', en: 'Filtering: {query}' },
      'library.clearSearch': { zh: '清除搜索', en: 'Clear search' },
      'library.emptyTitle': { zh: '没有找到匹配的规划词条', en: 'No planned topics match' },
      'library.emptyDesc': { zh: '试试更短的关键词，或清除搜索查看全部。', en: 'Try a shorter keyword or clear the search to see all topics.' },
      'library.planned': { zh: '规划中', en: 'Planned' },
      'library.published': { zh: '已发布', en: 'Published' },
      'article.verifiedBadge': { zh: '已交叉验证', en: 'Cross-verified' },
      'article.verifiedAt': { zh: '最后核验 {date}', en: 'Last verified {date}' },
      'article.readingTime': { zh: '{minutes} 分钟阅读', en: '{minutes} min read' },
      'article.sourceCount': { zh: '{count} 个来源', en: '{count} sources' },
      'article.accessed': { zh: '访问于 {date}', en: 'Accessed {date}' },
      'article.asideTitle': { zh: '核验信息', en: 'Verification' },
      'article.asideStatus': { zh: '状态：已交叉验证', en: 'Status: cross-verified' },
      'article.asideSources': { zh: '{count} 个可追溯来源', en: '{count} traceable sources' },
      'article.asideLimit': { zh: '基于公开资料交叉比对，未做独立实验复现。', en: 'Cross-checked against public sources; not independently reproduced.' },
      'article.verificationTitle': { zh: '核验记录与局限', en: 'Verification notes and limits' },
      'article.sourcesTitle': { zh: '参考来源', en: 'Sources' },
      'article.sourcesIntro': { zh: '以下来源均于 {date} 访问。A 类为一手或官方资料，B 类为权威二手资料；结论后的编号对应此列表。', en: 'All sources were accessed on {date}. Type A is primary/official material; type B is authoritative secondary material. Numbers after claims refer to this list.' },
      'article.citeAria': { zh: '跳到来源 {number}', en: 'Jump to source {number}' },
      'article.tableSource': { zh: '来源', en: 'Sources' },
      'article.exampleLink': { zh: '查看 C 示例', en: 'View C examples' },
      'examples.back': { zh: '返回词条', en: 'Back to entry' },
      'examples.badge': { zh: 'C 语言示例', en: 'C code examples' },
      'examples.cautionTitle': { zh: '使用说明', en: 'Before you run' },
      'examples.keyPointsTitle': { zh: '关键点', en: 'Key points' },
      'examples.count': { zh: '{count} 个示例', en: '{count} examples' },
      'examples.tabListAria': { zh: '选择示例', en: 'Choose an example' },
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
      'industry.eyebrow': { zh: 'INDUSTRY MAP · VERIFIED PROFILES', en: 'INDUSTRY MAP · VERIFIED PROFILES' },
      'industry.title': { zh: '产业图谱', en: 'Industry map' },
      'industry.desc': { zh: '沿着“上游支撑 → 芯片设计 → 模组与方案 → 软件与工具 → 系统集成 → 终端应用”理解谁在做什么、价值在哪里。', en: 'Follow the chain from upstream enablement to chips, modules, software, integration, and end applications to understand who does what and where value sits.' },
      'industry.notice': { zh: '当前仅展示栏目结构与企业档案模板，尚未录入任何公司结论或数据。', en: 'Only the section structure and company profile template are shown; no company conclusions or figures have been added.' },
      'industry.noticeVerified': { zh: '以下公司是按产业链环节选出的代表样本，不是完整名单；业务与产品描述依据公开官方资料，最后核验 {date}。', en: 'These are representative companies chosen for each value-chain stage, not an exhaustive list. Business and product descriptions come from public official material and were last verified on {date}.' },
      'industry.chainTitle': { zh: '产业链的六个观察位置', en: 'Six places to look along the value chain' },
      'industry.companiesKicker': { zh: 'COMPANY PROFILES', en: 'COMPANY PROFILES' },
      'industry.companiesTitle': { zh: '代表公司档案', en: 'Representative company profiles' },
      'industry.companiesDesc': { zh: '按六个观察位置选出的代表样本，说明主要业务边界与代表产品线；不按营收或市值排名，也不构成完整厂商名单。', en: 'Representative samples for the six stages, describing business boundaries and product lines. Not ranked by revenue or market value, and not an exhaustive vendor list.' },
      'industry.companyCount': { zh: '{count} 家代表公司', en: '{count} representative companies' },
      'industry.businessLabel': { zh: '主要业务', en: 'Business' },
      'industry.productsLabel': { zh: '代表产品 / 业务线', en: 'Products / lines' },
      'industry.sourcesLabel': { zh: '来源', en: 'Sources' },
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
      'radar.eyebrow': { zh: 'TECH RADAR · EVIDENCE BRIEFS', en: 'TECH RADAR · EVIDENCE BRIEFS' },
      'radar.title': { zh: '技术雷达', en: 'Tech radar' },
      'radar.desc': { zh: '这里先不急着下结论。列出值得追踪的问题，等证据足够时再给出趋势判断。', en: 'No conclusions yet. We list the questions worth tracking and wait for enough evidence before calling a trend.' },
      'radar.notice': { zh: '以下均为候选调研议题，不是已经确认的趋势结论。', en: 'Everything below is a candidate research question, not a confirmed trend.' },
      'radar.descVerified': { zh: '每个议题都基于公开资料给出阶段性的证据小结：现在能确认什么、还不能确认什么，都写清楚。', en: 'Each issue now has a short evidence-based brief: what public sources currently support, and what remains unresolved.' },
      'radar.noticeVerified': { zh: '以下是基于公开资料的阶段性判断，不是投资或选型建议；核验日期为 {date}，每条证据后的编号对应本条来源。', en: 'These are interim judgments from public sources, not investment or selection advice. Verified on {date}; citation numbers refer to that item’s sources.' },
      'radar.evidenceTitle': { zh: '证据要点', en: 'Evidence' },
      'radar.uncertaintyTitle': { zh: '仍不确定', en: 'Still uncertain' },
      'radar.sourcesTitle': { zh: '参考来源', en: 'Sources' },
      'radar.updated': { zh: '核验于 {date}', en: 'Verified {date}' },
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
      'foot.left': { zh: '嵌入式百科 · v0.3.0 · 来源与核验记录随文', en: 'Embedded Encyclopedia · v0.3.0 · Sources and verification notes included' },
      'foot.right': { zh: '{count} 条已发布词条 · 持续建设中', en: '{count} published entries · Still growing' },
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

      .ee-status-published { display: inline-flex; align-items: center; gap: 4px; padding: 2px 7px; border: 1px solid transparent; border-radius: 999px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .94em; font-weight: 650; line-height: 1.45; white-space: nowrap; }
      .ee-topic-card[data-published="true"] { box-shadow: var(--ee-shadow-sm), inset 0 0 0 1px var(--ee-accent-soft); }

      .ee-pub-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(255px, 1fr)); gap: 12px; }
      .ee-pub-card { position: relative; overflow: hidden; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; padding: 17px 17px 14px; border: 1px solid var(--ee-line); border-radius: 14px; background: var(--ee-surface); color: var(--ee-ink); text-align: left; box-shadow: var(--ee-shadow-sm); transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
      .ee-pub-card::before { content: ''; position: absolute; left: 0; top: 0; width: 100%; height: 2px; background: var(--ee-cat); opacity: .75; }
      .ee-pub-card:hover { transform: translateY(-1px); border-color: var(--ee-line-strong); box-shadow: var(--ee-shadow); }
      .ee-pub-top { display: flex; align-items: center; justify-content: space-between; width: 100%; gap: 8px; }
      .ee-pub-top .ee-status-published { padding: 2px 7px; font-size: .65em; }
      .ee-pub-title { font-size: 1em; font-weight: 650; line-height: 1.42; color: var(--ee-ink); }
      .ee-pub-summary { display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; font-size: .8em; line-height: 1.64; color: var(--ee-ink-2); }
      .ee-pub-foot { display: flex; align-items: center; flex-wrap: wrap; gap: 10px; width: 100%; margin-top: auto; padding-top: 5px; color: var(--ee-ink-3); font-size: .7em; }
      .ee-pub-arrow { margin-left: auto; color: var(--ee-ink-3); transition: transform .16s ease, color .16s ease; }
      .ee-pub-card:hover .ee-pub-arrow { transform: translateX(2px); color: var(--ee-cat); }

      .ee-article .ee-paper-lead { color: var(--ee-ink); font-size: .95em; line-height: 1.8; }
      .ee-article-meta-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 16px; }
      .ee-meta-chip { display: inline-flex; align-items: center; gap: 5px; padding: 4px 9px; border: 1px solid var(--ee-line); border-radius: 999px; background: var(--ee-surface-2); color: var(--ee-ink-2); font-size: .7em; line-height: 1.5; white-space: nowrap; }
      .ee-article-section { margin-top: 26px; padding-top: 22px; border-top: 1px solid var(--ee-line); }
      .ee-article-h2 { margin: 0 0 11px; font-size: 1.22em; line-height: 1.4; font-weight: 660; letter-spacing: -.01em; color: var(--ee-ink); }
      .ee-article-p { margin: 0 0 12px; font-size: .92em; line-height: 1.82; color: var(--ee-ink); }
      .ee-article-list { list-style: none; margin: 0 0 12px; padding: 0; display: flex; flex-direction: column; gap: 10px; }
      .ee-article-list > li { position: relative; padding-left: 16px; font-size: .89em; line-height: 1.8; color: var(--ee-ink); }
      .ee-article-list > li::before { content: ''; position: absolute; left: 2px; top: .72em; width: 5px; height: 5px; border-radius: 50%; background: var(--ee-accent-strong); opacity: .8; }
      .ee-cites { display: inline; margin-left: 3px; white-space: nowrap; font-size: .72em; line-height: 0; vertical-align: super; }
      .ee-cite { padding: 0 1px; border: 0; background: transparent; color: var(--ee-accent-strong); font-size: 1em; font-weight: 650; line-height: 1; cursor: pointer; white-space: nowrap; text-decoration: none; }
      .ee-cite:hover { text-decoration: underline; }
      .ee-article-table-wrap { overflow-x: auto; margin: 6px 0 14px; border: 1px solid var(--ee-line); border-radius: 11px; background: var(--ee-surface-2); }
      .ee-article-table { width: 100%; min-width: 640px; border-collapse: collapse; font-size: .78em; line-height: 1.62; color: var(--ee-ink); }
      .ee-article-table th, .ee-article-table td { padding: 10px 12px; border-bottom: 1px solid var(--ee-line); text-align: left; vertical-align: top; }
      .ee-article-table th { background: var(--ee-surface-3); color: var(--ee-ink); font-weight: 650; white-space: nowrap; }
      .ee-article-table tr:last-child td { border-bottom: 0; }
      .ee-article-table td:first-child { font-weight: 650; white-space: normal; color: var(--ee-ink); }
      .ee-source-intro { margin: 0 0 12px; font-size: .8em; line-height: 1.65; color: var(--ee-ink-2); }
      .ee-source-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 10px; }
      .ee-source-item { display: flex; align-items: flex-start; gap: 10px; padding: 11px 12px; border: 1px solid var(--ee-line); border-radius: 11px; background: var(--ee-surface-2); scroll-margin-top: 28px; }
      .ee-source-num { flex: none; width: 24px; height: 24px; display: inline-flex; align-items: center; justify-content: center; border-radius: 7px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .68em; font-weight: 650; line-height: 1; }
      .ee-source-body { min-width: 0; }
      .ee-source-link { color: var(--ee-ink); font-size: .82em; line-height: 1.55; font-weight: 600; text-decoration: none; overflow-wrap: anywhere; }
      .ee-source-link:hover { color: var(--ee-accent-strong); text-decoration: underline; }
      .ee-source-meta { margin-top: 3px; font-size: .68em; line-height: 1.55; color: var(--ee-ink-3); }
      .ee-source-note { margin: 5px 0 0; font-size: .76em; line-height: 1.62; color: var(--ee-ink-2); }

      .ee-company-stage { margin-top: 22px; }
      .ee-company-stage-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 12px; margin-bottom: 10px; }
      .ee-company-stage-title { margin: 0 0 5px; font-size: 1.05em; font-weight: 650; line-height: 1.4; color: var(--ee-ink); }
      .ee-company-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(280px, 1fr)); gap: 12px; }
      .ee-company-profile { display: flex; flex-direction: column; gap: 10px; padding: 16px 17px; }
      .ee-company-profile-head { display: flex; align-items: center; gap: 10px; }
      .ee-company-profile-name { margin: 0; font-size: 1em; font-weight: 650; line-height: 1.4; color: var(--ee-ink); }
      .ee-company-profile .ee-company-avatar { width: 32px; height: 32px; border-radius: 9px; border-style: solid; background: var(--ee-surface-2); color: var(--ee-ink-2); }
      .ee-company-section { display: flex; flex-direction: column; gap: 3px; }
      .ee-company-label { font-size: .67em; font-weight: 650; letter-spacing: .08em; text-transform: uppercase; color: var(--ee-ink-3); }
      .ee-company-text { margin: 0; font-size: .82em; line-height: 1.68; color: var(--ee-ink); }
      .ee-company-sources { display: flex; flex-wrap: wrap; align-items: baseline; gap: 6px 10px; margin-top: auto; padding-top: 8px; border-top: 1px solid var(--ee-line); }
      .ee-company-source-link { font-size: .72em; color: var(--ee-accent-strong); line-height: 1.5; text-decoration: none; border-bottom: 1px dotted currentColor; }
      .ee-company-source-link:hover { text-decoration: underline; }
      .ee-industry-rules { margin-top: 20px; }

      .ee-radar-topline { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; margin-bottom: 8px; }
      .ee-radar-updated { color: var(--ee-ink-3); font-size: .68em; line-height: 1.5; }
      .ee-radar-summary { margin: 0 0 12px; font-size: .92em; line-height: 1.8; color: var(--ee-ink); }
      .ee-radar-block { margin-top: 12px; }
      .ee-radar-subtitle { margin: 0 0 6px; font-size: .74em; font-weight: 650; letter-spacing: .04em; color: var(--ee-accent-strong); }
      .ee-radar-evidence-list { margin-bottom: 0 !important; gap: 8px !important; }
      .ee-radar-evidence-list > li { font-size: .86em !important; line-height: 1.75 !important; }
      .ee-radar-uncertainty { padding: 10px 12px; border: 1px solid var(--ee-amber-line); border-radius: 10px; background: var(--ee-amber-soft); }
      .ee-radar-uncertainty .ee-radar-subtitle { color: var(--ee-amber); }
      .ee-radar-uncertainty-text { margin: 0; font-size: .83em; line-height: 1.68; color: var(--ee-ink); }
      .ee-radar-sources { margin-top: 12px; padding-top: 10px; border-top: 1px solid var(--ee-line); font-size: .78em; color: var(--ee-ink-2); }
      .ee-radar-sources summary { cursor: pointer; color: var(--ee-accent-strong); font-weight: 600; outline-offset: 3px; }
      .ee-radar-sources[open] summary { margin-bottom: 10px; }
      .ee-radar-sources .ee-source-list { gap: 8px; }
      .ee-radar-sources .ee-source-item { padding: 9px 10px; }
      .ee-radar-brief .ee-radar-status { max-width: 150px; white-space: normal; line-height: 1.5; text-align: left; }

      .ee-article-title-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 18px; }
      .ee-article-title-row .ee-paper-title { flex: 1; min-width: 0; }
      .ee-example-link { flex: none; display: inline-flex; align-items: center; gap: 6px; margin-top: 12px; padding: 7px 11px; border: 1px solid var(--ee-line-strong); border-radius: 9px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .76em; font-weight: 650; line-height: 1.4; white-space: nowrap; transition: background .15s ease, border-color .15s ease, color .15s ease, transform .15s ease; }
      .ee-example-link:hover { background: var(--ee-accent); border-color: var(--ee-accent); color: var(--ee-accent-ink); }
      .ee-example-link:active { transform: translateY(1px); }
      .ee-code-page { width: 100%; max-width: 1120px; margin: 0 auto; padding: 27px 30px 24px; }
      .ee-code-caution { margin: 14px 0 0; padding: 11px 14px; border: 1px solid var(--ee-amber-line); border-radius: 10px; background: var(--ee-amber-soft); color: var(--ee-ink); font-size: .8em; line-height: 1.68; }
      .ee-code-caution strong { display: block; margin-bottom: 3px; font-size: .86em; color: var(--ee-amber); }
      .ee-code-tabs { display: flex; flex-wrap: wrap; gap: 8px; margin: 18px 0 14px; }
      .ee-code-tab { display: inline-flex; align-items: center; gap: 7px; min-height: 34px; padding: 5px 13px; border: 1px solid var(--ee-line); border-radius: 999px; background: var(--ee-surface-2); color: var(--ee-ink-2); font-size: .78em; font-weight: 550; text-align: left; transition: background .15s ease, border-color .15s ease, color .15s ease; }
      .ee-code-tab:hover { background: var(--ee-surface-3); color: var(--ee-ink); }
      .ee-code-tab[aria-selected="true"] { background: var(--ee-accent); border-color: var(--ee-accent); color: var(--ee-accent-ink); font-weight: 650; }
      .ee-code-tab-index { font-size: .84em; opacity: .7; font-variant-numeric: tabular-nums; }
      .ee-code-example { margin-top: 14px; padding: 18px 20px 20px; border: 1px solid var(--ee-line); border-radius: 14px; background: var(--ee-surface); box-shadow: var(--ee-shadow-sm); }
      .ee-code-example-head { display: flex; flex-wrap: wrap; align-items: center; gap: 9px; margin-bottom: 8px; }
      .ee-code-tag { display: inline-flex; align-items: center; padding: 2px 8px; border-radius: 6px; background: var(--ee-accent-soft); color: var(--ee-accent-strong); font-size: .68em; font-weight: 650; line-height: 1.6; }
      .ee-code-example-title { margin: 0 0 7px; font-size: 1.08em; font-weight: 650; line-height: 1.45; color: var(--ee-ink); }
      .ee-code-example-summary { margin: 0 0 13px; font-size: .88em; line-height: 1.75; color: var(--ee-ink); }
      .ee-code-scroll { margin: 0; border: 1px solid rgba(255, 255, 255, .13); border-radius: 12px; background: rgba(4, 10, 16, .82); overflow-x: auto; box-shadow: inset 0 1px 0 rgba(255, 255, 255, .06); scrollbar-width: thin; scrollbar-color: rgba(255, 255, 255, .28) transparent; }
      .ee-code-table { display: inline-block; min-width: 100%; padding: 13px 0; color: #e8f3ef; font-family: "Cascadia Code", "JetBrains Mono", Consolas, "Courier New", monospace; font-size: .78em; line-height: 1.68; tab-size: 4; }
      .ee-code-row { display: flex; min-height: 1.68em; }
      .ee-code-row:hover { background: rgba(255, 255, 255, .035); }
      .ee-code-line-no { flex: none; width: 46px; padding-right: 14px; text-align: right; color: #78908a; user-select: none; font-variant-numeric: tabular-nums; }
      .ee-code-line { white-space: pre; padding-right: 22px; }
      .ee-code-comment { color: #8fa7a1; font-style: italic; }
      .ee-code-keyword { color: #d8b4fe; }
      .ee-code-type { color: #7dd3fc; }
      .ee-code-string { color: #fcd34d; }
      .ee-code-number { color: #fda4af; }
      .ee-code-func { color: #93c5fd; }
      .ee-code-pre { color: #5eead4; }
      .ee-code-notes { margin-top: 14px; padding-top: 13px; border-top: 1px solid var(--ee-line); }
      .ee-code-notes-title { margin: 0 0 8px; font-size: .76em; font-weight: 650; letter-spacing: .02em; color: var(--ee-accent-strong); }
      .ee-code-notes ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 8px; }
      .ee-code-notes li { display: flex; align-items: flex-start; gap: 8px; font-size: .82em; line-height: 1.7; color: var(--ee-ink); }
      .ee-code-notes .ee-aside-icon { margin-top: 3px; color: var(--ee-accent-strong); }

      @container ee-main (max-width: 700px) {
        .ee-article-title-row { flex-direction: column; gap: 0; }
        .ee-example-link { margin-top: 0; }
        .ee-code-page { padding: 20px 18px 18px; }
        .ee-code-example { padding: 15px 13px 16px; }
      }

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
          h('p', { className: 'ee-side-card-text' }, t('side.text', { published: PUBLISHED_COUNT, total: TOTAL_TOPICS })),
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

    function HomeView({ t, loc, prefs, onOpenCategory, onOpenTopic, onView }) {
      const trustItems = [
        { title: 'home.trust1Title', desc: 'home.trust1Desc' },
        { title: 'home.trust2Title', desc: 'home.trust2Desc' },
        { title: 'home.trust3Title', desc: 'home.trust3Desc' },
      ]
      const roadmap = [
        { tag: 'home.road1Tag', title: 'home.road1Title', desc: 'home.road1Desc', current: false },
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
              { value: String(PUBLISHED_COUNT), label: 'home.statPublished' },
            ].map(stat => h('div', { key: stat.label, className: 'ee-hero-stat' },
              h('span', { className: 'ee-stat-num' }, stat.value),
              h('span', { className: 'ee-stat-label' }, t(stat.label)),
            )),
          ),
        ),
        PUBLISHED_ENTRIES.length > 0 ? h('section', { className: 'ee-section' },
          h('div', { className: 'ee-section-head' },
            h('div', null,
              h('p', { className: 'ee-kicker' }, t('home.publishedKicker')),
              h('h2', { className: 'ee-h2' }, t('home.publishedTitle')),
              h('p', { className: 'ee-sub' }, t('home.publishedDesc', { count: PUBLISHED_COUNT })),
            ),
            h('button', { type: 'button', className: 'ee-text-link', onClick: () => onView('library') },
              t('home.viewAll'), h(Icon, { name: 'arrow', size: 13 })),
          ),
          h('div', { className: 'ee-pub-grid' },
            PUBLISHED_ENTRIES.slice(0, 6).map(({ key, article, category, topic, categoryId, topicId }) => h('button', {
              key,
              type: 'button',
              className: `ee-pub-card ee-tone-${category.tone}`,
              onClick: () => onOpenTopic(categoryId, topicId),
            },
              h('span', { className: 'ee-pub-top' },
                h('span', { className: 'ee-topic-cat' },
                  h('span', { className: 'ee-topic-cat-dot' }),
                  tr(loc, category.title),
                ),
                h('span', { className: 'ee-status-published' },
                  h(Icon, { name: 'shield', size: 11 }),
                  t('article.verifiedBadge'),
                ),
              ),
              h('span', { className: 'ee-pub-title' }, tr(loc, topic.title)),
              h('span', { className: 'ee-pub-summary' }, tr(loc, article.summary)),
              h('span', { className: 'ee-pub-foot' },
                h('span', null, t('article.readingTime', { minutes: article.readingMinutes })),
                h('span', null, '·'),
                h('span', null, t('article.sourceCount', { count: article.sources.length })),
                h('span', { className: 'ee-pub-arrow' }, h(Icon, { name: 'arrow', size: 14 })),
              ),
            )),
          ),
        ) : null,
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
              const publishedInCategory = PUBLISHED_ENTRIES.filter(item => item.categoryId === category.id).length
              const plannedInCategory = category.topics.length - publishedInCategory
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
                    : publishedInCategory > 0 && plannedInCategory === 0
                      ? t('library.allPublished', { count: publishedInCategory })
                      : publishedInCategory > 0
                        ? t('library.categoryCounts', { published: publishedInCategory, planned: plannedInCategory })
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
              group.topics.map(topic => {
                const published = ENTRIES[`${group.category.id}/${topic.id}`] !== undefined
                return h('button', {
                  key: topic.id,
                  type: 'button',
                  className: `ee-topic-card ee-tone-${group.category.tone}`,
                  'data-published': published ? 'true' : 'false',
                  onClick: () => onOpenTopic(group.category.id, topic.id),
                },
                  h('span', { className: 'ee-topic-cat' },
                    h('span', { className: 'ee-topic-cat-dot' }),
                    tr(loc, group.category.title),
                  ),
                  h('span', { className: 'ee-topic-title' }, tr(loc, topic.title)),
                  h('span', { className: 'ee-topic-foot' },
                    published
                      ? h('span', { className: 'ee-status-published' }, h(Icon, { name: 'shield', size: 11 }), t('library.published'))
                      : h('span', { className: 'ee-status-planned' }, t('library.planned')),
                    h('span', { className: 'ee-topic-arrow' }, h(Icon, { name: 'arrow', size: 14 })),
                  ),
                )
              }),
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

    const C_KEYWORDS = new Set([
      'auto', 'break', 'case', 'const', 'continue', 'default', 'do', 'else', 'enum',
      'extern', 'for', 'goto', 'if', 'inline', 'register', 'restrict', 'return',
      'sizeof', 'static', 'struct', 'switch', 'typedef', 'union', 'volatile', 'while',
      '_Bool', 'true', 'false',
    ])
    const C_TYPES = new Set([
      'void', 'char', 'short', 'int', 'long', 'float', 'double', 'signed', 'unsigned',
      'int8_t', 'int16_t', 'int32_t', 'int64_t', 'uint8_t', 'uint16_t', 'uint32_t',
      'uint64_t', 'size_t', 'bool', 'NULL',
    ])
    const C_TOKEN_RE = /(\/\/[^\n]*)|("(?:\\.|[^"\\])*")|('(?:\\.|[^'\\])*')|(\b[A-Za-z_]\w*\b)|(\b\d[\w.]*\b)/g

    function highlightCLine(line) {
      if (line.trimStart().startsWith('#')) {
        return [h('span', { key: 'pre', className: 'ee-code-pre' }, line)]
      }
      const nodes = []
      let last = 0
      let match
      C_TOKEN_RE.lastIndex = 0
      while ((match = C_TOKEN_RE.exec(line)) !== null) {
        if (match.index > last) nodes.push(h('span', { key: `p${last}` }, line.slice(last, match.index)))
        const text = match[0]
        let cls
        if (match[1]) cls = 'ee-code-comment'
        else if (match[2] || match[3]) cls = 'ee-code-string'
        else if (match[4]) {
          if (C_TYPES.has(text)) cls = 'ee-code-type'
          else if (C_KEYWORDS.has(text)) cls = 'ee-code-keyword'
          else if (line[match.index + text.length] === '(') cls = 'ee-code-func'
        } else if (match[5]) cls = 'ee-code-number'
        nodes.push(h('span', { key: `t${match.index}`, ...(cls ? { className: cls } : {}) }, text))
        last = C_TOKEN_RE.lastIndex
      }
      if (last < line.length) nodes.push(h('span', { key: `e${last}` }, line.slice(last)))
      return nodes.length > 0 ? nodes : [h('span', { key: 'blank' }, ' ')]
    }

    function CodeExamplesView({ t, loc, category, examples, onBack }) {
      const [activeId, setActiveId] = useState(() => examples.examples[0].id)
      const sample = examples.examples.find(item => item.id === activeId) ?? examples.examples[0]
      const codeLines = String(sample.code).replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n')
      return h('div', { className: 'ee-view' },
        h('div', { className: 'ee-detail-top' },
          h('button', { type: 'button', className: 'ee-back-link', onClick: onBack },
            h(Icon, { name: 'left', size: 15 }), t('examples.back')),
        ),
        h('article', { className: `ee-paper ee-code-page ee-tone-${category.tone}` },
          h('div', { className: 'ee-paper-head' },
            h('span', { className: 'ee-topic-cat' },
              h('span', { className: 'ee-topic-cat-dot' }),
              tr(loc, category.title),
            ),
            h('span', { className: 'ee-status-published' },
              h(Icon, { name: 'code', size: 12 }),
              t('examples.badge'),
            ),
          ),
          h('h1', { className: 'ee-paper-title' }, tr(loc, examples.title)),
          h('p', { className: 'ee-paper-lead' }, tr(loc, examples.intro)),
          h('div', { className: 'ee-code-caution' },
            h('strong', null, t('examples.cautionTitle')),
            tr(loc, examples.caution),
          ),
          h('div', {
            className: 'ee-code-tabs', role: 'tablist', 'aria-label': t('examples.tabListAria'),
          },
            examples.examples.map((item, index) => h('button', {
              key: item.id,
              type: 'button',
              role: 'tab',
              id: `ee-code-tab-${item.id}`,
              'aria-selected': item.id === sample.id ? 'true' : 'false',
              'aria-controls': `ee-code-panel-${item.id}`,
              className: 'ee-code-tab',
              onClick: () => setActiveId(item.id),
            },
              h('span', { className: 'ee-code-tab-index' }, `0${index + 1}`),
              tr(loc, item.label),
            )),
          ),
          h('section', {
            key: sample.id,
            className: 'ee-code-example',
            role: 'tabpanel',
            id: `ee-code-panel-${sample.id}`,
            'aria-labelledby': `ee-code-tab-${sample.id}`,
          },
            h('div', { className: 'ee-code-example-head' },
              h('span', { className: 'ee-code-tag' }, tr(loc, sample.label)),
            ),
            h('h2', { className: 'ee-code-example-title' }, tr(loc, sample.title)),
            h('p', { className: 'ee-code-example-summary' }, tr(loc, sample.summary)),
            h('div', {
              className: 'ee-code-scroll', role: 'region',
              'aria-label': tr(loc, sample.title), tabIndex: 0,
            },
              h('div', { className: 'ee-code-table' },
                codeLines.map((line, index) => h('div', { key: index, className: 'ee-code-row' },
                  h('span', { className: 'ee-code-line-no', 'aria-hidden': 'true' }, String(index + 1)),
                  h('span', { className: 'ee-code-line' }, highlightCLine(line)),
                )),
              ),
            ),
            h('div', { className: 'ee-code-notes' },
              h('h3', { className: 'ee-code-notes-title' }, t('examples.keyPointsTitle')),
              h('ul', null, (sample.notes ?? []).map((note, index) => h('li', { key: index },
                h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'check', size: 14 })),
                h('span', null, tr(loc, note)),
              ))),
            ),
          ),
        ),
      )
    }

    function PublishedEntry({ t, loc, category, topic, article, onOpenExamples, onBack }) {
      const sourceNumbers = {}
      article.sources.forEach((sourceId, index) => {
        sourceNumbers[sourceId] = index + 1
      })
      const cite = (ids) => {
        if (!Array.isArray(ids) || ids.length === 0) return null
        const buttons = ids.map(sourceId => {
          const number = sourceNumbers[sourceId]
          if (number === undefined) return null
          return h('button', {
            key: sourceId,
            type: 'button',
            className: 'ee-cite',
            title: t('article.citeAria', { number }),
            'aria-label': t('article.citeAria', { number }),
            onClick: () => {
              const node = document.getElementById(`ee-src-${article.id}-${sourceId}`)
              if (node !== null && typeof node.scrollIntoView === 'function') {
                node.scrollIntoView({ behavior: 'smooth', block: 'center' })
              }
            },
          }, `[${number}]`)
        }).filter(Boolean)
        return buttons.length === 0 ? null : h('sup', { className: 'ee-cites' }, buttons)
      }
      const renderBlocks = (blocks) => (blocks ?? []).flatMap((block, blockIndex) => {
        if (block.type === 'paragraph') {
          return [h('p', { key: `p-${blockIndex}`, className: 'ee-article-p' },
            h('span', null, tr(loc, block.text)), cite(block.cites))]
        }
        if (block.type === 'bullets') {
          return [h('ul', { key: `ul-${blockIndex}`, className: 'ee-article-list' },
            (block.items ?? []).map((item, itemIndex) => h('li', { key: itemIndex },
              h('span', null, tr(loc, item.text)), cite(item.cites))))]
        }
        if (block.type === 'table') {
          return [h('div', { key: `table-${blockIndex}`, className: 'ee-article-table-wrap' },
            h('table', { className: 'ee-article-table' },
              h('thead', null, h('tr', null,
                (block.headers ?? []).map((header, headerIndex) => h('th', { key: headerIndex, scope: 'col' }, tr(loc, header))),
                h('th', { scope: 'col' }, t('article.tableSource')),
              )),
              h('tbody', null, (block.rows ?? []).map((row, rowIndex) => h('tr', { key: rowIndex },
                (row.cells ?? []).map((cell, cellIndex) => h('td', { key: cellIndex }, tr(loc, cell))),
                h('td', null, cite(row.cites)),
              ))),
            ))]
        }
        return []
      })
      return h('div', { className: 'ee-view' },
        h('div', { className: 'ee-detail-top' },
          h('button', { type: 'button', className: 'ee-back-link', onClick: onBack },
            h(Icon, { name: 'left', size: 15 }), t('detail.back')),
        ),
        h('div', { className: 'ee-detail-grid' },
          h('article', { className: `ee-paper ee-article ee-tone-${category.tone}` },
            h('div', { className: 'ee-paper-head' },
              h('span', { className: 'ee-topic-cat' },
                h('span', { className: 'ee-topic-cat-dot' }),
                tr(loc, category.title),
              ),
              h('span', { className: 'ee-status-published' },
                h(Icon, { name: 'shield', size: 12 }),
                t('article.verifiedBadge'),
              ),
            ),
            h('div', { className: 'ee-article-title-row' },
              h('h1', { className: 'ee-paper-title' }, tr(loc, topic.title)),
              typeof onOpenExamples === 'function'
                ? h('button', {
                  type: 'button', className: 'ee-example-link', onClick: onOpenExamples,
                  title: t('article.exampleLink'),
                }, h(Icon, { name: 'code', size: 15 }), t('article.exampleLink'), h(Icon, { name: 'arrow', size: 13 }))
                : null,
            ),
            h('p', { className: 'ee-paper-lead' }, tr(loc, article.summary)),
            h('div', { className: 'ee-article-meta-row' },
              h('span', { className: 'ee-meta-chip' }, h(Icon, { name: 'shield', size: 13 }), t('article.verifiedAt', { date: article.verifiedAt })),
              h('span', { className: 'ee-meta-chip' }, h(Icon, { name: 'library', size: 13 }), t('article.readingTime', { minutes: article.readingMinutes })),
              h('span', { className: 'ee-meta-chip' }, h(Icon, { name: 'check', size: 13 }), t('article.sourceCount', { count: article.sources.length })),
            ),
            article.sections.map(section => h('section', { key: section.id, className: 'ee-article-section' },
              h('h2', { className: 'ee-article-h2' }, tr(loc, section.title)),
              renderBlocks(section.blocks),
            )),
            h('section', { className: 'ee-article-section' },
              h('h2', { className: 'ee-article-h2' }, t('article.verificationTitle')),
              h('ul', { className: 'ee-article-list' },
                article.verification.map((item, index) => h('li', { key: index },
                  h('span', null, tr(loc, item.text)), cite(item.cites)))),
            ),
            h('section', { className: 'ee-article-section' },
              h('h2', { className: 'ee-article-h2' }, t('article.sourcesTitle')),
              h('p', { className: 'ee-source-intro' }, t('article.sourcesIntro', { date: article.verifiedAt })),
              h('ol', { className: 'ee-source-list' },
                article.sources.map((sourceId, index) => {
                  const source = SOURCES[sourceId]
                  if (source === undefined) return null
                  return h('li', {
                    key: sourceId,
                    id: `ee-src-${article.id}-${sourceId}`,
                    className: 'ee-source-item',
                  },
                    h('span', { className: 'ee-source-num' }, String(index + 1)),
                    h('div', { className: 'ee-source-body' },
                      h('a', {
                        className: 'ee-source-link', href: source.url,
                        target: '_blank', rel: 'noopener noreferrer',
                      }, tr(loc, source.title)),
                      h('div', { className: 'ee-source-meta' },
                        `${tr(loc, source.publisher)} · ${t(`sources.tier${source.kind}`)} · ${t('article.accessed', { date: source.accessed })}`),
                      h('p', { className: 'ee-source-note' }, tr(loc, source.note)),
                    ),
                  )
                }),
              ),
            ),
          ),
          h('aside', { className: 'ee-aside' },
            h('div', { className: 'ee-aside-card' },
              h('h2', { className: 'ee-aside-title' }, t('article.asideTitle')),
              h('ul', { className: 'ee-aside-list' },
                h('li', { key: 'status' },
                  h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'shield', size: 14 })),
                  t('article.asideStatus')),
                h('li', { key: 'date' },
                  h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'check', size: 14 })),
                  t('article.verifiedAt', { date: article.verifiedAt })),
                h('li', { key: 'sources' },
                  h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'library', size: 14 })),
                  t('article.asideSources', { count: article.sources.length })),
                h('li', { key: 'limit' },
                  h('span', { className: 'ee-aside-icon' }, h(Icon, { name: 'info', size: 14 })),
                  t('article.asideLimit')),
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

    function TopicPreview({ t, loc, category, topic, article, onOpenExamples, onBack }) {
      if (article !== undefined) {
        return h(PublishedEntry, { t, loc, category, topic, article, onOpenExamples, onBack })
      }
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

    function CompanyProfile({ t, loc, company }) {
      const sourceIds = Array.isArray(company.sources) ? company.sources : []
      return h('article', { className: 'ee-card ee-company-profile' },
        h('div', { className: 'ee-company-profile-head' },
          h('span', { className: 'ee-company-avatar' }, h(Icon, { name: 'building', size: 17 })),
          h('h3', { className: 'ee-company-profile-name' }, tr(loc, company.name)),
        ),
        h('div', { className: 'ee-company-section' },
          h('div', { className: 'ee-company-label' }, t('industry.businessLabel')),
          h('p', { className: 'ee-company-text' }, tr(loc, company.business)),
        ),
        h('div', { className: 'ee-company-section' },
          h('div', { className: 'ee-company-label' }, t('industry.productsLabel')),
          h('p', { className: 'ee-company-text' }, tr(loc, company.products)),
        ),
        sourceIds.length > 0 ? h('div', { className: 'ee-company-sources' },
          h('span', { className: 'ee-company-label' }, t('industry.sourcesLabel')),
          sourceIds.map((sourceId, index) => {
            const source = INDUSTRY_SOURCES[sourceId]
            if (source === undefined) return null
            return h('a', {
              key: sourceId, className: 'ee-company-source-link',
              href: source.url, target: '_blank', rel: 'noopener noreferrer',
              title: tr(loc, source.title),
            }, `${index + 1}. ${tr(loc, source.publisher)}`)
          }),
        ) : null,
      )
    }

    function IndustryView({ t, loc, onOpenCategory }) {
      const fields = ['industry.field1', 'industry.field2', 'industry.field3', 'industry.field4', 'industry.field5']
      const hasProfiles = Object.keys(INDUSTRY_COMPANIES).length > 0
      const verifiedDate = INDUSTRY_META.verifiedAt ?? '2026-12-17'
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('industry.eyebrow')),
          h('h1', null, t('industry.title')),
          h('p', null, t('industry.desc')),
        ),
        h('div', { className: 'ee-notice' },
          h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
          h('span', null, t(hasProfiles ? 'industry.noticeVerified' : 'industry.notice', { date: verifiedDate })),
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
        hasProfiles
          ? h('section', { className: 'ee-section' },
            h('div', { className: 'ee-section-head' },
              h('div', null,
                h('p', { className: 'ee-kicker' }, t('industry.companiesKicker')),
                h('h2', { className: 'ee-h2' }, t('industry.companiesTitle')),
                h('p', { className: 'ee-sub' }, t('industry.companiesDesc')),
              ),
            ),
            STAGES.map(stage => {
              const companies = INDUSTRY_COMPANIES[stage.id]
              if (!Array.isArray(companies) || companies.length === 0) return null
              return h('div', { key: stage.id, className: 'ee-company-stage' },
                h('div', { className: 'ee-company-stage-head' },
                  h('div', null,
                    h('p', { className: 'ee-kicker' }, `STAGE ${stage.num}`),
                    h('h3', { className: 'ee-company-stage-title' }, tr(loc, stage.title)),
                    h('p', { className: 'ee-sub' }, tr(loc, stage.desc)),
                  ),
                  h('span', { className: 'ee-tag' }, t('industry.companyCount', { count: companies.length })),
                ),
                h('div', { className: 'ee-company-grid' },
                  companies.map((company, index) => h(CompanyProfile, { key: `${stage.id}-${index}`, t, loc, company })),
                ),
              )
            }),
          )
          : h('div', { className: 'ee-two-col' },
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
            ),
          ),
        hasProfiles ? h('section', { className: 'ee-card ee-rule-card ee-industry-rules' },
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
        ) : null,
      )
    }

    function RadarBriefCard({ t, loc, item, index }) {
      const sourceIds = Array.isArray(item.sources) ? item.sources : []
      const numbers = {}
      sourceIds.forEach((sourceId, sourceIndex) => { numbers[sourceId] = sourceIndex + 1 })
      const cite = (ids) => {
        if (!Array.isArray(ids) || ids.length === 0) return null
        const nodes = ids.map(sourceId => {
          const source = RADAR_SOURCES[sourceId]
          const number = numbers[sourceId]
          if (source === undefined || number === undefined) return null
          return h('a', {
            key: sourceId, className: 'ee-cite', href: source.url,
            target: '_blank', rel: 'noopener noreferrer',
            title: tr(loc, source.title),
          }, `[${number}]`)
        }).filter(Boolean)
        return nodes.length === 0 ? null : h('sup', { className: 'ee-cites' }, nodes)
      }
      return h('article', { className: `ee-radar-item ee-radar-brief ee-tone-${item.tone}` },
        h('span', { className: 'ee-radar-index' }, String(index + 1).padStart(2, '0')),
        h('div', { className: 'ee-radar-body' },
          h('div', { className: 'ee-radar-topline' },
            h('span', { className: 'ee-tag' }, tr(loc, item.tag)),
            h('span', { className: 'ee-radar-updated' }, t('radar.updated', { date: item.updated ?? RADAR_META.verifiedAt ?? '2026-12-17' })),
          ),
          h('h2', { className: 'ee-radar-title' }, tr(loc, item.title)),
          h('p', { className: 'ee-radar-summary' }, tr(loc, item.summary)),
          h('div', { className: 'ee-radar-block' },
            h('h3', { className: 'ee-radar-subtitle' }, t('radar.evidenceTitle')),
            h('ul', { className: 'ee-article-list ee-radar-evidence-list' },
              (item.evidence ?? []).map((evidence, evidenceIndex) => h('li', { key: evidenceIndex },
                h('span', null, tr(loc, evidence.text)), cite(evidence.cites))),
            ),
          ),
          h('div', { className: 'ee-radar-block ee-radar-uncertainty' },
            h('h3', { className: 'ee-radar-subtitle' }, t('radar.uncertaintyTitle')),
            h('p', { className: 'ee-radar-uncertainty-text' }, tr(loc, item.uncertainty)),
          ),
          h('details', { className: 'ee-radar-sources' },
            h('summary', null, `${t('radar.sourcesTitle')} (${sourceIds.length})`),
            h('ol', { className: 'ee-source-list' },
              sourceIds.map((sourceId, sourceIndex) => {
                const source = RADAR_SOURCES[sourceId]
                if (source === undefined) return null
                return h('li', { key: sourceId, className: 'ee-source-item' },
                  h('span', { className: 'ee-source-num' }, String(sourceIndex + 1)),
                  h('div', { className: 'ee-source-body' },
                    h('a', {
                      className: 'ee-source-link', href: source.url,
                      target: '_blank', rel: 'noopener noreferrer',
                    }, tr(loc, source.title)),
                    h('div', { className: 'ee-source-meta' },
                      `${tr(loc, source.publisher)} · ${t(`sources.tier${source.kind}`)} · ${t('article.accessed', { date: source.accessed })}`),
                    h('p', { className: 'ee-source-note' }, tr(loc, source.note)),
                  ),
                )
              }),
            ),
          ),
        ),
        h('span', { className: 'ee-radar-status' },
          h(Icon, { name: 'radar', size: 12 }),
          tr(loc, item.status),
        ),
      )
    }

    function RadarView({ t, loc }) {
      const hasBriefs = RADAR_BRIEFS.length > 0
      const verifiedDate = RADAR_META.verifiedAt ?? '2026-12-17'
      return h('div', { className: 'ee-view' },
        h('header', { className: 'ee-view-head' },
          h('p', { className: 'ee-kicker' }, t('radar.eyebrow')),
          h('h1', null, t('radar.title')),
          h('p', null, t(hasBriefs ? 'radar.descVerified' : 'radar.desc')),
        ),
        h('div', { className: 'ee-notice' },
          h('span', { className: 'ee-notice-icon' }, h(Icon, { name: 'info', size: 15 })),
          h('span', null, hasBriefs ? t('radar.noticeVerified', { date: verifiedDate }) : t('radar.notice')),
        ),
        h('div', { className: 'ee-radar-list' },
          hasBriefs
            ? RADAR_BRIEFS.map((item, index) => h(RadarBriefCard, { key: item.id, t, loc, item, index }))
            : RADAR.map((item, index) => h('article', { key: item.id, className: `ee-radar-item ee-tone-${item.tone}` },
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
        h('span', null, t('foot.right', { count: PUBLISHED_COUNT })),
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
      const [examplesOpen, setExamplesOpen] = useState(false)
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
      }, [view, category, topic, examplesOpen])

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
        setExamplesOpen(false)
        closeSearch()
      }

      const openTopic = (categoryId, topicId) => {
        setView('library')
        setCategory(categoryId)
        setTopic({ categoryId, topicId })
        setExamplesOpen(false)
        closeSearch()
      }

      const selectView = (next) => {
        setView(next)
        setTopic(null)
        setExamplesOpen(false)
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
        setExamplesOpen(false)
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
          const article = ENTRIES[`${group.id}/${entry.id}`]
          const examples = article === undefined ? undefined : CODE_EXAMPLES[article.id]
          if (examplesOpen && examples !== undefined) {
            content = h(CodeExamplesView, {
              key: article.id, t, loc, category: group, examples,
              onBack: () => setExamplesOpen(false),
            })
          } else {
            content = h(TopicPreview, {
              t, loc, category: group, topic: entry, article,
              onOpenExamples: examples === undefined ? undefined : () => setExamplesOpen(true),
              onBack: () => {
                setExamplesOpen(false)
                setTopic(null)
              },
            })
          }
        } else {
          content = h(LibraryView, {
            t, loc, prefs, category, query,
            onCategory: (id) => {
              setCategory(id)
              setTopic(null)
              setExamplesOpen(false)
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
        content = h(HomeView, { t, loc, prefs, onOpenCategory: openCategory, onOpenTopic: openTopic, onView: selectView })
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
