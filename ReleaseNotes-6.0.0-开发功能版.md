# 【WPF-VisionMaster】机器视觉通用平台 HALCON 6.0 版本发布说明

> 比较范围：`v5.0.0..dev-6.0.0`
> 提交数量：475
> 变更规模：1811 个文件，新增约 41.5 万行，删除约 28.1 万行（其中 6.0 帮助文档 169 个文件、新增约 11.1 万行）
> 运行框架：继续使用 `.NET 8 / net8.0-windows`
> 时间跨度：2026 年 9 月至 2026 年 12 月

## 版本概述

WPF-VisionMaster 6.0 围绕三条主线升级，把平台从「视觉流程搭建工具」推进到「AI 可直接编排的工业机器视觉平台」：

1. **MCP 接入 AI**：桌面端内嵌 MCP Server（默认 `http://127.0.0.1:3001/mcp`），把项目创建、流程编排、节点参数、ROI、模板训练、流程运行与结果读取全部暴露为标准 MCP 工具，共 **62 个工具、14 个 ToolService**。AI 助手（如 WorkBuddy）可以通过自然语言或结构化调用直接操作软件，完成方案搭建、现场调试与结果验收。
2. **深度集成 HALCON 24.11**：HALCON 成为一等视觉后端，新增独立的 HALCON 版应用 `H.App.VisionMaster.Halcon`；HALCON 插件覆盖定位、测量、识别、标定、颜色处理、图像处理、缺陷检测、分割合并与 YOLO 等方向，可与 OpenCV 算子在同一流程中组合使用。
3. **VisionMaster 主要算子已实现**：对照通用视觉软件的能力体系，6.0 已实现从采集、定位与匹配、几何测量、识别、标定、图像处理、颜色处理、缺陷检测到逻辑通信与深度学习推理的主要算子：**179 个可添加模块**、**129 个已登记 GUID 节点帮助文档**、**138 篇已完成节点文档（待生成 0）**。

工程侧同期变化包括：应用形态拆分为三个对称应用 + 共享 UI 库 `H.VisionMaster.UI`；结果判断统一为 `OK / NG / Error` 三态语义；新增结果形状样式化机制（StyledInput）与 TextDisplay 显示名表达式注入；颜色抽取与颜色分割共用「框选颜色范围」交互；6.0 帮助文档中心共 169 个文件。

## 一、MCP 接入 AI：把视觉软件变成 AI 可直接编排的能力集合

### 1.1 服务形态

| 项 | 说明 |
|---|---|
| 服务位置 | 内嵌在桌面应用进程中（`H.Modules.MCP` + `H.VisionMaster.MCP` / `H.VisionMaster.MCP.Base`） |
| 端点 | `http://127.0.0.1:3001/mcp` |
| 协议 | JSON-RPC over SSE（Streamable HTTP / SSE） |
| 启动方式 | 主窗口 `Loaded` 后自动启动，无需额外进程 |
| 发现方式 | `tools/list` 探测工具清单；`describe_node_operator` 查询节点算子自描述 |

最小调用示例（验证服务在线并读取应用状态）：

```bash
curl -s http://127.0.0.1:3001/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"get_app_state","arguments":{}}}'
```

> 说明：该端点只接受 `POST`，`GET` 返回 405 属正常，表明服务已监听。

### 1.2 工具分布（62 个工具 / 14 个 ToolService）

| 类别 | ToolService | 数量 | 代表工具 |
|---|---|---:|---|
| 应用状态 | `AppMcpToolService` | 1 | `get_app_state` |
| 项目 | `VisionProjectMcpToolService` | 5 | `get_project_state`、`list_projects`、`create_project`、`open_project`、`save_current_project` |
| 流程 | `VisionDiagramMcpToolService` | 5 | `list_diagrams`、`create_diagram`、`select_diagram`、`delete_diagram`、`validate_diagram` |
| 节点与连线 | `VisionNodeMcpToolService` | 17 | `list_node_modules`、`add_node`、`insert_node`、`append_node`、`connect_nodes`、`align_nodes`、`set_node_property`、`get_node_json`、`set_node_json`、`compile_script` |
| 运行与结果 | `VisionRunMcpToolService` | 4 | `run_diagram`、`get_run_result`、`stop_diagram`、`reset_diagram` |
| 参数发现 | `VisionSchemaMcpToolService` | 4 | `list_node_properties`、`list_output_expressions`、`list_available_expressions`、`get_node_property` |
| 算子自描述 | `VisionNodeOperatorMcpToolService` | 1 | `describe_node_operator` |
| ROI 与组合上下文 | `VisionRoiGroupMcpToolService` | 6 | `list_roi_shapes`、`get_roi_shape`、`set_roi_shape`、`enter_group`、`exit_group`、`get_group_context` |
| 组合模块 IO | `VisionGroupIoMcpToolService` | 2 | `list_group_io`、`set_group_io` |
| HALCON 模板 | `HalconTemplateMcpToolService`（插件） | 3 | `train_template`、`import_template`、`create_contour_match_template_model` |
| 参考项目 | `VisionReferenceProjectMcpToolService` | 4 | `list_reference_projects`、`get_reference_project_json`、`search_reference_projects`、`get_reference_node_json` |
| 系统日志 | `SystemLogMcpToolService` | 4 | `get_log_info`、`list_log_files`、`read_system_log`、`search_system_log` |
| 系统设置 | `SystemSettingMcpToolService` | 5 | `list_system_settings`、`get_system_setting`、`set_system_setting_value`、`save_system_settings`、`reload_system_settings` |
| 缺陷检测 | `DefectDetectionMcpToolService`（插件） | 1 | `train_anomaly_detection` |

> 工具对外名称以 `tools/list` 返回为准；插件新增的工具可由 `describe_node_operator` 自动发现，无需改动主程序。

### 1.3 核心范式：自发现 + 项目同构 JSON 闭环

MCP 不是一张封闭的静态参数表，而是「先发现、再读写、后校验运行」的闭环：

1. **发现能力**：`list_node_modules`、`list_node_properties`、`list_output_expressions`、`list_roi_shapes`，不猜属性路径、表达式名或 ROI 形状；
2. **编排流程**：`create_project` / `create_diagram` → `add_node` / `insert_node` / `append_node` → `connect_nodes` / `set_link_ports` / `align_nodes`；
3. **配置参数**：`set_node_property` / `set_node_properties` 按点分路径写参数；复杂数据型字段用 `get_node_json` / `set_node_json` 读写与项目文件同构的完整节点 JSON（保留 `$type`）；
4. **配置 ROI**：`get_roi_shape` / `set_roi_shape` 读写原生形状 JSON；
5. **训练模板**：`train_template` 基于「图片 + ROI」现场训练形状 / NCC 灰度模板，`create_contour_match_template_model` 创建轮廓形状模型，`create_position_reference` 为位置修正节点捕获基准位姿；
6. **校验运行**：`validate_diagram` 校验空图片源、连线、孤立节点与未设表达式，`run_diagram` 运行，`get_run_result` 读取逐节点输出与 `StatusResult`；
7. **保存交付**：`save_current_project` 保存当前项目。

### 1.4 插件动态注册

任何插件或节点都可以通过标注 `[McpServerTool]` 与 `[Description]` 新增工具，框架按约定自动注册；系统级的日志与系统设置工具来自框架层 `H.Modules.MCP`，视觉业务工具来自 `H.VisionMaster.MCP`，HALCON 模板与缺陷检测工具由 HALCON 插件自行注册。

### 1.5 WorkBuddy 集成

帮助中心提供《MCP-WorkBuddy集成》《MCP-提示词示例》《MCP-案例实战》等文档，给出了在 WorkBuddy 中连接本地 MCP 服务、用自然语言从零构建测量流程的完整示例；所有示例遵循「模板经图片 + ROI 现场训练」「交付给出可复现的 MCP 调用序列」的独立构建标准。

> **能力边界说明**：6.0 的 AI 编排属于**初版**，主链路（建项目 / 建流程 / 加节点 / 配参数 / ROI / 模板训练 / 校验运行 / 读结果）已工具化；复杂功能仍需三方面继续补齐——① 为各算子特有逻辑、结果后处理与复合操作**补充更多 MCP 工具**；② **使用推理与工具调用能力更强的 AI 模型**，以支撑多轮调用、长上下文与自查纠错；③ 为具体场景配套**匹配的 Skills** 沉淀参数经验与操作规范。现阶段 AI 编排结果应视为初稿，需工程师核对与实测。

## 二、深度集成 HALCON 24.11

### 2.1 依赖与工程方式

5.0 版本通过 `HintPath ..\..\Dll\halcondotnet.dll` 手工引用 HALCON 程序集；6.0 改为 NuGet 包统一引用：

```xml
<PackageReference Include="MVTec.HalconDotNet" Version="24111.0.0" />
```

同时在共享 UI 库中新增 `HalconDependencyItem`（依赖项管理），在三应用启动依赖清单中与 OpenCvSharp4、YOLO、PaddleOCR 等并列注册，运行环境检查与依赖展示更一致。

### 2.2 独立 HALCON 版应用

6.0 新增 `H.App.VisionMaster.Halcon`：

| 项 | 说明 |
|---|---|
| 标题 / 副标题 | `WPF-VisionMaster HALCON` / `Halcon-24.11版本` |
| 启动背景 | 支持配置启动背景图 |
| 组成 | 共享 UI 库 `H.VisionMaster.UI` + `H.VisionMaster.Halcon` + `H.VisionMaster.Zoo.Halcon` + HALCON 插件 |
| MCP | 同样内嵌 MCP Server，HALCON 模板工具随插件注册 |

### 2.3 HALCON 插件清单（`Plugins/Halcons`）

| 类别 | 插件项目 |
|---|---|
| 定位与匹配 | `H.VisionMaster.Plugins.Halcon.Localization` |
| 几何测量 | `H.VisionMaster.Plugins.Halcon.Measure` |
| 识别与字符 | `H.VisionMaster.Plugins.Halcon.Recognition` |
| 标定 | `H.VisionMaster.Plugins.Halcon.Calibration` |
| 颜色处理 | `H.VisionMaster.Plugins.Halcon.ColorPreprocessing` |
| 图像预处理 | `H.VisionMaster.Plugins.Halcon.ImagePreprocessing` |
| 缺陷检测 | `H.VisionMaster.Plugins.Halcon.DefectDetection` |
| 分割合并 | `H.VisionMaster.Plugins.Halcon.SplitCombine` |
| 计算与变量 | `H.VisionMaster.Plugins.Halcon.Calculation` |
| 采集与相机 | `H.VisionMaster.Plugins.Halcon.Capturing`、`H.VisionMaster.Plugins.Halcon.CameraCapturing` |
| 深度学习 | `H.VisionMaster.Plugins.Halcon.Yolo` |
| 示例 | `H.VisionMaster.Plugins.Halcon.Demo` |

另附 18 个 `H.VisionMaster.Plugins.HalconDocument.*` 算子文档库（Core、Image、Regions、Morphology、Matching、Matching3D、OCR、Segmentation、Classification、Filter、Graphics、Lines、Object、File、System、Tools、Tuple、XLD），用于承载 HALCON 文档算子与分类组织。

### 2.4 MCP 支持 HALCON 模板训练

HALCON 模板训练（形状 / NCC 灰度模板、轮廓形状模型）已纳入 MCP 工具，AI 可以基于用户图片 + ROI 现场训练模板并挂接到节点，再经 `validate_diagram` / `run_diagram` 验证。

## 三、VisionMaster 主要算子已实现

### 3.1 规模与文档

| 指标 | 数量 | 口径 |
|---|---:|---|
| 流程图可添加模块 | 179 | 帮助中心《MCP 概览》与源码模块注册 |
| 已登记 GUID 节点帮助文档 | 129 | HALCON 71 + 通用 51 + 通信 5 + 采集 2 |
| 已完成节点文档 | 138 | 含 9 篇未实现占位说明页；待生成 0 |
| 6.0 帮助中心文件 | 169 | HTML / 资源 / 任务清单 |

### 3.2 算子覆盖（按能力域）

| 能力域 | 代表算子 |
|---|---|
| 定位与匹配 | 高精度匹配、快速匹配、灰度匹配、轮廓匹配、图形定位、Blob 分析、边缘查找、卡尺工具、平行线 / 中线 / 垂线 / 角平分线查找、四边形与矩形检测、目标跟踪 |
| 几何与像素测量 | 直线 / 圆 / 椭圆查找与拟合、线线、线圆、圆圆、点线、点圆、点点测量、间距检测、亮度测量、像素统计、直方图工具、顶点检测、边缘 / 圆弧缺陷检测 |
| 识别与字符 | QR 二维码、条码识别、字符识别（PaddleOCR 4.5.3）、ML 分类、表面缺陷滤波、字符缺陷检测、异常检测 |
| 标定与坐标 | N 点标定、N 图像标定、标定板标定、相机映射、映射标定、畸变标定、平移旋转标定、旋转标定、坐标系、标定加载、位置修正、点集对位、单位与坐标转换 |
| 图像处理与颜色 | 图像滤波、二值化、掩膜、形态学、图像增强、阴影校正、图像组合、归一化、图像运算、仿射 / 逆仿射 / 几何变换、圆环展开、畸变校正、图像拼接、清晰度评估、帧平均、多图融合；颜色转换、颜色测量、颜色识别、颜色分割、颜色抽取 |
| 逻辑、通信与推理 | 条件分支、条件检测、脚本（C#）、组合模块、变量计算、数据集合 / 筛选 / 分类 / 排序、耗时统计；接收 / 发送数据、协议解析 / 组装、相机 IO、心跳与触发配置；ONNX、YOLO 与 Excel 报表输出 |

### 3.3 结果体系与交互增强

- **结果判断三态语义**：`OK()` 正常继续；`NG()` 置结果状态为 0 但继续后续流程；`Error()` 作为数据 / 算法异常停止执行。节点通过 `StatusResult` 输出统一结果状态（成功为 1，否则 0），MCP 的 `get_run_result` 可直接读取。
- **StyledInput 结果形状**：结果预览属性按约定声明（`Result` 结尾、带 `Display` 元数据并实现 `IVisionStyledInput`），框架在 `CreateResultShapes()` 自动发现并生成预览形状；执行末尾统一 `SetGeometry`，交互绘制与运行结果保持一致。
- **TextDisplay 表达式**：支持通用视觉软件 `{显示名}` 风格，`{}` 取当前节点、`[]` 取前序表达式，基类注入模块状态，子类声明业务结果属性名，并收敛到 `ThisInputExpressionKey`。
- **交互式 ShapeState**：屏蔽区域绘制（HALCON 区域点集构造修正）、像素描边 / 橡皮擦（半径 Popup 配置 + 实时预览圆）、框选颜色范围（十字准星取色、实时框选矩形、通道分位数范围生成）。
- **颜色抽取与颜色分割共用框选**：抽出 `IColorRangePickable` 接口与 `ColorRangeRangesPresenterBase<T>` 基类，`ColorRangePickPresenter` 对接接口，颜色抽取与颜色分割使用同一套框选颜色范围逻辑；同时修正通道输入 Owner 未级联导致阈值恒为 0 / 255、以及 `PixelFormats` 通道顺序解析（HALCON 为 Rgb24、OpenCV 为 Bgra32）导致取色偏色的问题。

## 四、应用形态与工程结构

### 4.1 三个应用 + 一个共享 UI 库

| 形态 | 工程 | 标题 / 版本 | 说明 |
|---|---|---|---|
| 全量混合版 | `H.App.VisionMaster` | WPF-VisionMaster / 6.1.0 | 同时引用 HALCON 与 OpenCV，副标题「OpenCV+Halcon混合版本」 |
| HALCON 版 | `H.App.VisionMaster.Halcon` | WPF-VisionMaster HALCON / 6.1.0 | 基于 HALCON 24.11，副标题「Halcon-24.11版本」 |
| OpenCV 版 | `H.App.VisionMaster.OpenCV` | WPF-VisionMaster OpenCV / 6.1.0 | 基于 OpenCV 后端 |
| 共享 UI 库 | `H.VisionMaster.UI` | — | 公共窗口、呈现器、服务、主题与依赖项，由三应用共同引用 |

> 版本号以各工程 `csproj` 的 `Version / AssemblyVersion / FileVersion` 为准。

### 4.2 业务层下沉

5.0 时位于应用壳内的项目、流程、呈现器与节点数据，在 6.0 下沉为独立库，例如：`H.VisionMaster.Project`、`H.VisionMaster.DiagramData`、`H.VisionMaster.NodeData`、`H.VisionMaster.NodeData.Base`、`H.VisionMaster.NodeGroup`、`H.VisionMaster.ResultPresenter`、`H.VisionMaster.ShapeBox`、`H.VisionMaster.ShapeZoomBox`、`H.VisionMaster.Branch`、`H.VisionMaster.Calculation`、`H.VisionMaster.Calibration`、`H.VisionMaster.Communication`、`H.VisionMaster.Data`、`H.VisionMaster.DetectRecord`、`H.VisionMaster.Group`、`H.VisionMaster.ImageBox`、`H.VisionMaster.Message`、`H.VisionMaster.Network`、`H.VisionMaster.OCR`、`H.VisionMaster.Script`、`H.VisionMaster.Yolo`、`H.VisionMaster.MCP`、`H.VisionMaster.MCP.Base`。

应用壳只保留启动入口、后端依赖组装与主题资源，后端差异集中在 `H.VisionMaster.Halcon` / `H.VisionMaster.Halcons` 与 `H.VisionMaster.OpenCVs.*`。

### 4.3 插件目录按后端拆分

| 目录 | 插件 | 说明 |
|---|---|---|
| `Plugins/Halcons` | 13 个 `H.VisionMaster.Plugins.Halcon.*` + 18 个 `HalconDocument.*` | HALCON 后端业务插件与文档算子库 |
| `Plugins/OpenCVs` | 15 个 `H.VisionMaster.Plugins.OpenCV.*` | OpenCV 后端插件（含 Onnx、LightSimulation、CameraCalibration 等） |
| `Plugins`（根） | 6 个通用插件 | `Calculation`、`Communication`、`DetectRecord`、`GeometryGeneration`、`LogicTool`、`Network` |

插件编译后仍按 `Plugins/<AssemblyName>` 输出到三个应用的输出目录（`PluginOutputRoots` 同时指向全量版、HALCON 版、OpenCV 版）。

## 五、不兼容变更

### 5.1 UI 库改名与程序集迁移

5.0 的公共 UI 代码位于应用工程内，6.0 抽出为独立库并定名为 `H.VisionMaster.UI`（命名空间、程序集名均为 `H.VisionMaster.UI`）。涉及：

- XAML 资源 URI：`pack://application:,,,/H.App.VisionMaster.UI;component/...` 改为 `pack://application:,,,/H.VisionMaster.UI;component/...`；
- 项目引用与 `global using` 中的命名空间：`H.App.VisionMaster.UI.*` 改为 `H.VisionMaster.UI.*`；
- 历史项目 JSON 与 `projects.json` 中 `$type` 的命名空间与程序集段：`, H.App.VisionMaster.UI` 改为 `, H.VisionMaster.UI`（含泛型声明中 `]]` 结尾的写法）。

### 5.2 插件项目命名与路径变化

5.0 插件为 `Plugins/H.VisionMaster.Plugins.*` 平铺结构；6.0 按后端拆分为 `Plugins/Halcons/H.VisionMaster.Plugins.Halcon.*` 与 `Plugins/OpenCVs/H.VisionMaster.Plugins.OpenCV.*`。原有的项目引用路径、程序集名与命名空间需要同步映射；自定义插件建议改为独立项目并按新的插件输出规则部署。

### 5.3 结果判断语义变化

6.0 将节点结果判断统一为三态：`OK` 继续、`NG` 置 `StatusResult = 0` 但继续执行、`Error` 停止。5.0 的节点结果判断中没有独立的 `NG` 语义，升级后需要检查原有「不达标即终止」的节点：如果希望不达标仍继续后续流程，改用 `NG`；如果必须中断，保留 `Error`。

### 5.4 结果形状声明方式变化

结果预览形状由 `StyledInput` 机制自动发现（属性名以 `Result` 结尾、带 `Display` 特性并实现 `IVisionStyledInput`）；若自定义节点曾使用 `BrowsableInResultShape` 标记，6.0 已不再据此创建结果形状，需要改为新机制声明。

### 5.5 历史项目数据

由于 `$type` 中的命名空间 / 程序集名变化（UI 库改名、插件迁移），5.0 保存的项目文件可能出现找不到类型、无法反序列化或属性恢复失败。升级前必须备份真实项目，并用副本验证；批量替换 `$type` 后仍建议逐项检查节点连线、ROI 与相机配置。

### 5.6 HALCON 引用方式

从 `HintPath ..\..\Dll\halcondotnet.dll` 改为 NuGet `MVTec.HalconDotNet 24111.0.0`。二次开发工程如果直接引用了 `halcondotnet.dll`，需要改为 NuGet 引用或统一版本；部署机器仍需具备 HALCON 24.11 运行环境与授权。

## 六、二次开发升级建议

1. **不要直接合并两个版本**。建议从 `dev-6.0.0` 建立独立迁移分支，只迁移业务插件与配置，不把 5.0 的 `Source` 或旧 `csproj` 整体覆盖过来。
2. **先验证未经修改的 6.0**：递归初始化子模块、还原 NuGet、编译 `Solution/WPF-VisionMaster.sln`，分别启动三个应用，确认 HALCON、OpenCV、相机与 `Plugins` 目录加载正常。
3. **自定义节点改为独立插件**：只引用必要的基础库与节点基类，不修改官方插件；新增 MCP 工具时按 `[McpServerTool]` 约定标注，即可被 AI 助手自动发现。
4. **历史项目批量迁移**：复制项目文件后批量替换 `$type` 中的旧命名空间 / 程序集名，在 6.0 中逐个打开并另存为新文件，不覆盖原文件。
5. **检查 XAML 与资源**：核对 `pack://application:,,,/H.VisionMaster.UI;component/...`、自定义控件命名空间、`Generic.xaml` 合并路径与图片资源类型。
6. **验证原生依赖与 MCP**：在无开发环境的干净机器上验证 HALCON 24.11、OpenCvSharp4、PaddleOCR、ONNX/YOLO 运行时与相机 SDK；验证 MCP 服务 `GET` 返回 405、`tools/list` 可列出工具、`get_app_state` 可正常返回。

## 七、推荐升级顺序

1. 固定并备份 `v5.0.0` 与生产项目数据。
2. 初始化 `dev-6.0.0` 全部子模块并编译运行原始 6.0。
3. 迁移配置、主题与基础服务（同步替换 UI 库命名空间与资源 URI）。
4. 新建业务插件工程，逐个迁移自定义节点与结果形状声明。
5. 转换历史项目数据并逐项验证节点、连线、ROI 与相机配置。
6. 验证 HALCON / OpenCV 原生运行时与相机 SDK。
7. 接入 MCP，用 `tools/list` 与 `describe_node_operator` 验证工具发现与调用闭环。
8. 完成回归测试后再替换生产版本。

## 八、总体建议

> 6.0 的核心变化是「AI 可编排」与「HALCON 一等后端」：把 6.0 当作新平台，将 5.0 的二次开发功能逐项移植为插件，并通过 MCP 工具链验证每个流程的可复现性，而不是对两个分支进行整体代码合并。

## 附：参考资料与源码位置

| 内容 | 位置 |
|---|---|
| 帮助文档中心（HALCON 6.0） | `Document/Home/WPF-VisionMaster-Halcon/6.0/zh-cn/index.html` |
| MCP 总览 / 工具清单 / 案例实战 | 同目录 `MCP-概览.html`、`MCP-工具清单.html`、`MCP-案例实战.html` 等 9 篇 |
| 节点文档生成任务清单 | 同目录 `节点文档生成任务清单.md` |
| 版本发布页 | `Document/Home/visionmaster-halcon-6.0.html` |
| 版本历史 | `Document/Home/visionmaster-releases.html` |
| 项目仓库 | `https://github.com/HeBianGu/WPF-VisionMaster` |

> 注：本文统计数字来自 `v5.0.0..dev-6.0.0` 的 Git 变更、6.0 帮助中心文档与当前源码；三个应用版本号统一为 6.1.0，以各工程 `csproj` 为准。
