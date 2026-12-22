import SwiftUI

private enum LabStyle {
    static let background = Color(red: 0.035, green: 0.055, blue: 0.09)
    static let panel = Color(red: 0.075, green: 0.105, blue: 0.16)
    static let panelLight = Color(red: 0.10, green: 0.14, blue: 0.21)
    static let line = Color.white.opacity(0.085)
    static let muted = Color(red: 0.57, green: 0.64, blue: 0.75)
    static let blue = Color(red: 0.38, green: 0.65, blue: 1.0)
    static let cyan = Color(red: 0.28, green: 0.88, blue: 0.91)
    static let green = Color(red: 0.37, green: 0.83, blue: 0.62)
    static let amber = Color(red: 1.0, green: 0.72, blue: 0.35)
    static let red = Color(red: 1.0, green: 0.40, blue: 0.43)
}

private struct Architecture: Identifiable {
    let id: String
    let name: String
    let subtitle: String
    let symbol: String

    static let all: [Architecture] = [
        .init(id: "persistent_core", name: "Persistent Neural Core", subtitle: "Recurrent state across token chunks.", symbol: "waveform.path"),
        .init(id: "sparse_experts", name: "Adaptive Sparse Experts", subtitle: "Learned routing between expert pathways.", symbol: "point.3.connected.trianglepath.dotted"),
        .init(id: "predictive_world_model", name: "Predictive World Model", subtitle: "Future-representation prediction objective.", symbol: "sparkles"),
        .init(id: "associative_memory", name: "Associative Neural Memory", subtitle: "Content-addressed learned memory.", symbol: "brain"),
        .init(id: "self_organizing", name: "Self-Organizing Architecture", subtitle: "Adaptive connections across layers.", symbol: "circle.hexagongrid"),
        .init(id: "transformer_baseline", name: "Transformer Baseline", subtitle: "Standard decoder-only control model.", symbol: "square.stack.3d.up")
    ]
}

struct ContentView: View {
    @EnvironmentObject private var service: StructureAIService
    @State private var selectedTab = 0
    @State private var showConnection = false

    var body: some View {
        TabView(selection: $selectedTab) {
            NavigationStack { OverviewView() }
                .tabItem { Label("Overview", systemImage: "square.grid.2x2.fill") }
                .tag(0)
            NavigationStack { ModelsView() }
                .tabItem { Label("Models", systemImage: "circle.hexagongrid.fill") }
                .tag(1)
            NavigationStack { PlaygroundView() }
                .tabItem { Label("Compare", systemImage: "text.bubble.fill") }
                .tag(2)
            NavigationStack { ActivityView() }
                .tabItem { Label("Activity", systemImage: "waveform.path") }
                .tag(3)
            NavigationStack { SettingsView() }
                .tabItem { Label("Settings", systemImage: "slider.horizontal.3") }
                .tag(4)
        }
        .tint(LabStyle.blue)
        .task {
            if !service.hasCredentials { showConnection = true }
            while !Task.isCancelled {
                if service.hasCredentials { await service.refresh() }
                try? await Task.sleep(nanoseconds: 8_000_000_000)
            }
        }
        .sheet(isPresented: $showConnection) { ConnectionSheet() }
    }
}

private struct OverviewView: View {
    @EnvironmentObject private var service: StructureAIService

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 22) {
                BrandHeader()
                hero
                WorkerStatusCard()
                datasetCard
                trainingCard
                modelsPreview
                footer
            }
            .padding(.horizontal, 18)
            .padding(.top, 14)
            .padding(.bottom, 34)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .navigationBarHidden(true)
        .refreshable { await service.refresh() }
    }

    private var hero: some View {
        ZStack(alignment: .leading) {
            RoundedRectangle(cornerRadius: 27).fill(
                LinearGradient(colors: [Color(red: 0.11, green: 0.25, blue: 0.43), Color(red: 0.08, green: 0.13, blue: 0.23), Color(red: 0.12, green: 0.18, blue: 0.30)], startPoint: .topLeading, endPoint: .bottomTrailing)
            )
            Circle().fill(LabStyle.blue.opacity(0.19)).frame(width: 180).blur(radius: 2).offset(x: 230, y: -55)
            Circle().stroke(LabStyle.cyan.opacity(0.22), lineWidth: 1).frame(width: 155).offset(x: 230, y: -55)
            VStack(alignment: .leading, spacing: 11) {
                Text("STRUCTUREAI  /  LAB").font(.system(size: 10, weight: .bold, design: .rounded)).tracking(2.1).foregroundStyle(LabStyle.cyan)
                Text("Research the\nnext architecture.").font(.system(size: 31, weight: .bold, design: .rounded)).tracking(-0.8).foregroundStyle(.white)
                Text("Six models. One shared dataset.\nMeasured, not guessed.").font(.system(size: 14, weight: .medium)).foregroundStyle(.white.opacity(0.68))
                HStack(spacing: 7) {
                    Image(systemName: "cpu").font(.system(size: 11, weight: .bold))
                    Text("REMOTE TRAINING CONTROL").font(.system(size: 9, weight: .bold, design: .rounded)).tracking(1.2)
                }
                .foregroundStyle(.white.opacity(0.86))
                .padding(.horizontal, 11).padding(.vertical, 8)
                .background(.white.opacity(0.09), in: Capsule())
                .padding(.top, 3)
            }
            .padding(23)
        }
        .frame(height: 220)
        .clipShape(RoundedRectangle(cornerRadius: 27))
        .overlay(RoundedRectangle(cornerRadius: 27).stroke(.white.opacity(0.10), lineWidth: 1))
    }

    private var datasetCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHeading(title: "Shared dataset", caption: "One training source for every model", symbol: "externaldrive.fill")
            HStack(alignment: .center) {
                VStack(alignment: .leading, spacing: 4) {
                    Text(service.datasetReady ? "Corpus ready" : "No corpus prepared")
                        .font(.system(size: 18, weight: .semibold))
                    Text(service.datasetReady ? "FineWeb dataset is available to the worker." : "Prepare a shared FineWeb sample before training.")
                        .font(.system(size: 12)).foregroundStyle(LabStyle.muted)
                }
                Spacer()
                StatusDot(color: service.datasetReady ? LabStyle.green : LabStyle.amber)
            }
            if service.datasetReady {
                HStack(spacing: 8) {
                    MiniStat(label: "Documents", value: documentCount(service.dataset["documents"]))
                    MiniStat(label: "Train tokens", value: number((service.dataset["tokens"] as? [String: Any])?["train"]))
                    MiniStat(label: "Vocabulary", value: number(service.dataset["vocab_size"]))
                }
            }
            Button {
                Task { await service.prepareDataset() }
            } label: {
                HStack {
                    if service.isWorking { ProgressView().tint(.black) }
                    Text("Prepare 10,000 documents")
                    Spacer()
                    Image(systemName: "arrow.up.right")
                }
                .font(.system(size: 14, weight: .semibold))
                .foregroundStyle(.black)
                .padding(.horizontal, 16).frame(height: 48)
                .background(LabStyle.cyan, in: RoundedRectangle(cornerRadius: 14))
            }
            .disabled(!service.isConnected || service.jobActive || service.isWorking)
        }
        .labCard()
    }

    private var trainingCard: some View {
        VStack(alignment: .leading, spacing: 14) {
            SectionHeading(title: "Training control", caption: "Smoke profile · sequential run", symbol: "bolt.fill")
            HStack(alignment: .firstTextBaseline, spacing: 4) {
                Text("\(intValue(service.suite["completed"]))").font(.system(size: 34, weight: .bold, design: .rounded))
                Text("/ 6 models complete").font(.system(size: 13)).foregroundStyle(LabStyle.muted)
                Spacer()
                Text(statusLabel(service.suite["state"] as? String ?? "not_started"))
                    .font(.system(size: 11, weight: .bold)).foregroundStyle(stateColor(service.suite["state"] as? String ?? ""))
            }
            ProgressView(value: progressValue).tint(LabStyle.blue)
            Text(service.jobActive ? "A remote job is currently running." : "A 100,000-token pilot trains each small model.").font(.system(size: 12)).foregroundStyle(LabStyle.muted)
            HStack(spacing: 10) {
                Button {
                    Task { await service.trainSmokeSuite() }
                } label: {
                    Label("Train all six", systemImage: "play.fill")
                        .frame(maxWidth: .infinity).frame(height: 47)
                }
                .buttonStyle(PrimaryLabButton())
                .disabled(!service.isConnected || !service.datasetReady || service.jobActive || service.isWorking)
                Button {
                    Task { await service.stopJob() }
                } label: {
                    Image(systemName: "stop.fill").frame(width: 49, height: 47)
                }
                .buttonStyle(SecondaryLabButton())
                .disabled(!service.isConnected || !service.jobActive || service.isWorking)
            }
            Text("The iPhone is the control surface. Training runs on the connected worker, not on this device.")
                .font(.system(size: 11)).foregroundStyle(LabStyle.muted)
        }
        .labCard()
    }

    private var modelsPreview: some View {
        VStack(alignment: .leading, spacing: 13) {
            SectionHeading(title: "The six architectures", caption: "Five experiments plus one baseline", symbol: "circle.hexagongrid.fill")
            ForEach(Architecture.all) { architecture in
                HStack(spacing: 12) {
                    Image(systemName: architecture.symbol).font(.system(size: 16, weight: .semibold)).foregroundStyle(LabStyle.blue)
                        .frame(width: 40, height: 40).background(LabStyle.blue.opacity(0.10), in: RoundedRectangle(cornerRadius: 12))
                    VStack(alignment: .leading, spacing: 3) {
                        Text(architecture.name).font(.system(size: 13, weight: .semibold))
                        Text(modelState(architecture.id)).font(.system(size: 11)).foregroundStyle(LabStyle.muted)
                    }
                    Spacer()
                    StatusDot(color: stateColor(service.models[architecture.id]?["state"] as? String ?? "not_trained"))
                }
            }
        }
        .labCard()
    }

    private var footer: some View {
        Text("STRUCTUREAI  ·  NATIVE IOS CLIENT  ·  v0.1")
            .font(.system(size: 9, weight: .bold, design: .rounded)).tracking(1.5)
            .foregroundStyle(LabStyle.muted.opacity(0.65)).frame(maxWidth: .infinity).padding(.top, 4)
    }

    private var progressValue: Double {
        let completed = Double(intValue(service.suite["completed"]))
        let current = Double(service.models.values.first(where: { $0["state"] as? String == "running" })?["progress"] as? Double ?? 0)
        return min(1, (completed + current) / 6)
    }

    private func modelState(_ id: String) -> String {
        let state = service.models[id]?["state"] as? String ?? "not_trained"
        if state == "not_trained" { return "Awaiting first training run" }
        if let loss = service.models[id]?["validation_loss"] { return "Validation loss · \(loss)" }
        return statusLabel(state)
    }
}

private struct WorkerStatusCard: View {
    @EnvironmentObject private var service: StructureAIService

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                SectionHeading(title: "Compute worker", caption: "Remote machine status", symbol: "server.rack")
                Spacer()
                HStack(spacing: 6) {
                    StatusDot(color: service.isConnected ? LabStyle.green : LabStyle.red)
                    Text(service.isConnected ? "ONLINE" : "OFFLINE")
                        .font(.system(size: 10, weight: .bold, design: .rounded)).tracking(1)
                        .foregroundStyle(service.isConnected ? LabStyle.green : LabStyle.muted)
                }
            }
            HStack(spacing: 9) {
                HardwareTile(icon: "cpu", title: "GPU", value: service.hardware["gpu_name"] as? String ?? "Not detected")
                HardwareTile(icon: "memorychip", title: "FREE RAM", value: memoryValue(service.hardware["ram_available_mb"]))
                HardwareTile(icon: "internaldrive", title: "FREE STORAGE", value: service.hardware["persistent_disk_free_gb"].map { "\($0) GB" } ?? "—")
            }
            if let error = service.lastError {
                Text(error).font(.system(size: 11)).foregroundStyle(LabStyle.red)
            } else {
                Text(service.statusMessage).font(.system(size: 11)).foregroundStyle(LabStyle.muted)
            }
            Button {
                Task { await service.refresh() }
            } label: {
                HStack {
                    Image(systemName: "arrow.clockwise")
                    Text(service.isLoading ? "Refreshing…" : "Refresh worker")
                    Spacer()
                    if service.isLoading { ProgressView().tint(LabStyle.blue) }
                }
                .font(.system(size: 13, weight: .semibold)).foregroundStyle(.white)
                .padding(.horizontal, 14).frame(height: 43)
                .background(LabStyle.panelLight, in: RoundedRectangle(cornerRadius: 12))
            }
            .disabled(service.isLoading || !service.hasCredentials)
        }
        .labCard()
    }
}

private struct ModelsView: View {
    @EnvironmentObject private var service: StructureAIService
    private let columns = [GridItem(.flexible(), spacing: 11), GridItem(.flexible(), spacing: 11)]

    var body: some View {
        ScrollView(showsIndicators: false) {
            VStack(alignment: .leading, spacing: 18) {
                pageHeader("Model directory", subtitle: "Explore the six architectures and inspect their actual training state.")
                LazyVGrid(columns: columns, spacing: 11) {
                    ForEach(Architecture.all) { architecture in
                        NavigationLink {
                            ModelDetailView(architecture: architecture)
                        } label: {
                            ModelGridCard(architecture: architecture)
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(18)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .refreshable { await service.refresh() }
    }
}

private struct ModelGridCard: View {
    @EnvironmentObject private var service: StructureAIService
    let architecture: Architecture
    private var state: [String: Any] { service.models[architecture.id] ?? [:] }
    private var modelState: String { state["state"] as? String ?? "not_trained" }

    var body: some View {
        VStack(alignment: .leading, spacing: 11) {
            Image(systemName: architecture.symbol)
                .font(.system(size: 20, weight: .semibold)).foregroundStyle(LabStyle.cyan)
                .frame(width: 44, height: 44).background(LabStyle.cyan.opacity(0.10), in: RoundedRectangle(cornerRadius: 13))
            Text(architecture.name).font(.system(size: 14, weight: .bold)).foregroundStyle(.white).multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading).fixedSize(horizontal: false, vertical: true)
            Text(architecture.subtitle).font(.system(size: 11)).foregroundStyle(LabStyle.muted).multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading).lineLimit(3).frame(height: 42, alignment: .top)
            HStack(spacing: 6) {
                StatusDot(color: stateColor(modelState))
                Text(statusLabel(modelState)).font(.system(size: 10, weight: .semibold)).foregroundStyle(LabStyle.muted).lineLimit(1)
            }
            ProgressView(value: max(0, min(1, state["progress"] as? Double ?? 0))).tint(LabStyle.blue)
        }
        .padding(14).frame(maxWidth: .infinity, alignment: .leading)
        .background(LabStyle.panel, in: RoundedRectangle(cornerRadius: 18))
        .overlay(RoundedRectangle(cornerRadius: 18).stroke(LabStyle.line, lineWidth: 1))
    }
}

private struct ModelDetailView: View {
    @EnvironmentObject private var service: StructureAIService
    let architecture: Architecture
    private var data: [String: Any] { service.models[architecture.id] ?? [:] }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                Image(systemName: architecture.symbol).font(.system(size: 28)).foregroundStyle(LabStyle.cyan).frame(width: 62, height: 62).background(LabStyle.cyan.opacity(0.10), in: RoundedRectangle(cornerRadius: 18))
                Text(architecture.name).font(.system(size: 29, weight: .bold, design: .rounded)).tracking(-0.5)
                Text(architecture.subtitle).foregroundStyle(LabStyle.muted)
                HStack {
                    StatusDot(color: stateColor(data["state"] as? String ?? "not_trained"))
                    Text(statusLabel(data["state"] as? String ?? "not_trained")).font(.system(size: 12, weight: .bold))
                }
                .padding(12).background(LabStyle.panel, in: RoundedRectangle(cornerRadius: 13))
                VStack(spacing: 0) {
                    DetailRow(title: "Parameters", value: data["parameters_millions"].map { "\($0) million" } ?? "Not measured")
                    DetailRow(title: "Tokens seen", value: number(data["tokens_seen"]))
                    DetailRow(title: "Training loss", value: stringValue(data["loss"]))
                    DetailRow(title: "Validation loss", value: stringValue(data["validation_loss"]))
                    DetailRow(title: "Test loss", value: stringValue(data["test_loss"]))
                    DetailRow(title: "Tokens per second", value: stringValue(data["tokens_per_second"]))
                    DetailRow(title: "Device", value: stringValue(data["device"]))
                    DetailRow(title: "Checkpoint", value: data["checkpoint"] as? String ?? "Not saved")
                }
                .labCard()
                Text("Only values reported by the worker are shown here. A model is not considered trained until its run completes and its checkpoint is saved.")
                    .font(.system(size: 12)).foregroundStyle(LabStyle.muted)
            }
            .padding(18)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .toolbarColorScheme(.dark, for: .navigationBar)
    }
}


private struct PlaygroundView: View {
    @EnvironmentObject private var service: StructureAIService
    @State private var prompt = "Explain why efficient neural network architectures matter."

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 17) {
                pageHeader("Model playground", subtitle: "Send the same prompt to every available checkpoint and compare the outputs.")
                VStack(alignment: .leading, spacing: 10) {
                    Text("SHARED PROMPT").font(.system(size: 10, weight: .bold, design: .rounded)).tracking(1.3).foregroundStyle(LabStyle.muted)
                    TextEditor(text: $prompt)
                        .font(.system(size: 14))
                        .scrollContentBackground(.hidden)
                        .frame(minHeight: 125)
                        .padding(9)
                        .background(LabStyle.background, in: RoundedRectangle(cornerRadius: 13))
                        .overlay(RoundedRectangle(cornerRadius: 13).stroke(LabStyle.line, lineWidth: 1))
                    Button {
                        Task { await service.compareModels(prompt: prompt) }
                    } label: {
                        HStack {
                            if service.isGenerating { ProgressView().tint(.black) }
                            Text(service.isGenerating ? "Comparing…" : "Run on all six models")
                            Spacer()
                            Image(systemName: "arrow.right")
                        }.frame(maxWidth: .infinity).frame(height: 48)
                    }
                    .buttonStyle(PrimaryLabButton())
                    .disabled(!service.isConnected || prompt.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty || service.isGenerating || service.jobActive)
                    Text("This calls the worker's existing compare-generation endpoint. Models without completed checkpoints will be marked as not trained.")
                        .font(.system(size: 11)).foregroundStyle(LabStyle.muted)
                }.labCard()

                if let error = service.lastError {
                    Text(error).font(.system(size: 12)).foregroundStyle(LabStyle.red).labCard()
                }

                if !service.compareResults.isEmpty {
                    VStack(alignment: .leading, spacing: 12) {
                        SectionHeading(title: "Comparison output", caption: "One prompt · up to six checkpoints", symbol: "chart.bar.xaxis")
                        ForEach(Array(service.compareResults.enumerated()), id: \.offset) { entry in
                            let result = entry.element
                            VStack(alignment: .leading, spacing: 8) {
                                HStack {
                                    Text(result["name"] as? String ?? result["model_id"] as? String ?? "Model").font(.system(size: 13, weight: .bold))
                                    Spacer()
                                    Text(statusLabel(result["state"] as? String ?? "unknown"))
                                        .font(.system(size: 10, weight: .bold))
                                        .foregroundStyle(stateColor(result["state"] as? String ?? ""))
                                }
                                Text(result["text"] as? String ?? result["error"] as? String ?? "No output returned.")
                                    .font(.system(size: 12)).foregroundStyle(.white.opacity(0.82)).textSelection(.enabled)
                                if let speed = result["tokens_per_second"] {
                                    Text("\(speed) tokens/sec").font(.system(size: 10)).foregroundStyle(LabStyle.muted)
                                }
                            }
                            .padding(13)
                            .background(LabStyle.background, in: RoundedRectangle(cornerRadius: 13))
                        }
                    }.labCard()
                }
            }
            .padding(18)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
    }
}

private struct ActivityView: View {
    @EnvironmentObject private var service: StructureAIService

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 17) {
                pageHeader("Activity", subtitle: "Worker output and training progress from the connected machine.")
                HStack {
                    Label(service.jobActive ? "Job running" : "No active job", systemImage: service.jobActive ? "waveform" : "pause.circle")
                        .font(.system(size: 13, weight: .semibold))
                    Spacer()
                    Button { Task { await service.refresh() } } label: {
                        Image(systemName: "arrow.clockwise").font(.system(size: 13, weight: .bold)).foregroundStyle(LabStyle.blue)
                    }
                }
                .padding(14).labCard()
                VStack(alignment: .leading, spacing: 10) {
                    Text("LATEST WORKER LOGS").font(.system(size: 10, weight: .bold, design: .rounded)).tracking(1.4).foregroundStyle(LabStyle.muted)
                    if service.logLines.isEmpty {
                        Text("No logs available. Connect to a worker and refresh.").font(.system(size: 12)).foregroundStyle(LabStyle.muted).padding(.vertical, 20)
                    } else {
                        ForEach(Array(service.logLines.enumerated()), id: \.offset) { entry in
                            Text(entry.element).font(.system(size: 10, design: .monospaced)).foregroundStyle(.white.opacity(0.78)).frame(maxWidth: .infinity, alignment: .leading).textSelection(.enabled)
                            Divider().overlay(LabStyle.line)
                        }
                    }
                }
                .labCard()
                if let error = service.lastError {
                    Text(error).font(.system(size: 12)).foregroundStyle(LabStyle.red).labCard()
                }
            }
            .padding(18)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .refreshable { await service.refresh() }
    }
}

private struct SettingsView: View {
    @EnvironmentObject private var service: StructureAIService
    @State private var showConnection = false

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                pageHeader("Settings", subtitle: "Connect this iPhone to your remote StructureAI training worker.")
                VStack(alignment: .leading, spacing: 12) {
                    SectionHeading(title: "Worker connection", caption: service.serverURL.isEmpty ? "No server configured" : service.serverURL, symbol: "link")
                    HStack(spacing: 7) {
                        StatusDot(color: service.isConnected ? LabStyle.green : LabStyle.red)
                        Text(service.isConnected ? "Connected and authenticated" : "Not connected").font(.system(size: 12, weight: .semibold))
                    }
                    Button { showConnection = true } label: {
                        Label("Configure connection", systemImage: "link.badge.plus").frame(maxWidth: .infinity).frame(height: 48)
                    }.buttonStyle(PrimaryLabButton())
                    Button { Task { await service.refresh() } } label: {
                        Label("Test connection", systemImage: "antenna.radiowaves.left.and.right").frame(maxWidth: .infinity).frame(height: 46)
                    }.buttonStyle(SecondaryLabButton())
                    Text("Your access token is stored in the iOS Keychain. Use an HTTPS worker URL when connecting over the internet.")
                        .font(.system(size: 11)).foregroundStyle(LabStyle.muted)
                }
                .labCard()
                VStack(alignment: .leading, spacing: 10) {
                    SectionHeading(title: "About this app", caption: "StructureAI Native · Version 0.1", symbol: "info.circle")
                    Text("A mobile control panel for the six-model architecture research suite. The app displays worker-reported state and sends authenticated commands to the existing FastAPI worker.")
                        .font(.system(size: 12)).foregroundStyle(LabStyle.muted)
                    Text("This app does not train the large models locally. A connected remote machine performs dataset preparation, training, and generation.")
                        .font(.system(size: 12)).foregroundStyle(LabStyle.muted)
                }
                .labCard()
            }
            .padding(18)
        }
        .background(LabStyle.background.ignoresSafeArea())
        .toolbar(.hidden, for: .navigationBar)
        .sheet(isPresented: $showConnection) { ConnectionSheet() }
    }
}

private struct ConnectionSheet: View {
    @EnvironmentObject private var service: StructureAIService
    @Environment(\.dismiss) private var dismiss
    @State private var url: String
    @State private var token: String
    @State private var connecting = false

    init() {
        _url = State(initialValue: UserDefaults.standard.string(forKey: "structureai.serverURL") ?? "")
        _token = State(initialValue: "")
    }

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 17) {
                Text("Connect your worker").font(.system(size: 27, weight: .bold, design: .rounded))
                Text("Paste the HTTPS address and dashboard token generated when you started structureai.server.")
                    .font(.system(size: 13)).foregroundStyle(LabStyle.muted)
                VStack(alignment: .leading, spacing: 7) {
                    Text("WORKER URL").font(.system(size: 10, weight: .bold, design: .rounded)).tracking(1.2).foregroundStyle(LabStyle.muted)
                    TextField("https://your-worker.example.com", text: $url)
                        .keyboardType(.URL).textInputAutocapitalization(.never).autocorrectionDisabled()
                        .padding(14).background(LabStyle.panel, in: RoundedRectangle(cornerRadius: 12))
                    Text("ACCESS TOKEN").font(.system(size: 10, weight: .bold, design: .rounded)).tracking(1.2).foregroundStyle(LabStyle.muted).padding(.top, 5)
                    SecureField("Paste your worker token", text: $token)
                        .textInputAutocapitalization(.never).autocorrectionDisabled()
                        .padding(14).background(LabStyle.panel, in: RoundedRectangle(cornerRadius: 12))
                }
                if let error = service.lastError {
                    Text(error).font(.system(size: 12)).foregroundStyle(LabStyle.red)
                }
                Button {
                    connecting = true
                    Task {
                        await service.connect(url: url, accessToken: token)
                        connecting = false
                        if service.isConnected { dismiss() }
                    }
                } label: {
                    HStack {
                        if connecting { ProgressView().tint(.black) }
                        Text(connecting ? "Connecting…" : "Connect securely")
                        Spacer()
                        Image(systemName: "arrow.right")
                    }
                    .frame(maxWidth: .infinity).frame(height: 50)
                }
                .buttonStyle(PrimaryLabButton())
                .disabled(connecting || url.isEmpty || token.isEmpty)
                Spacer()
            }
            .padding(22)
            .background(LabStyle.background.ignoresSafeArea())
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Done") { dismiss() }.foregroundStyle(LabStyle.blue) }
            }
        }
        .preferredColorScheme(.dark)
    }
}

private struct BrandHeader: View {
    var body: some View {
        HStack {
            HStack(spacing: 8) {
                ZStack {
                    RoundedRectangle(cornerRadius: 10).fill(LabStyle.blue.opacity(0.15)).frame(width: 34, height: 34)
                    Image(systemName: "circle.hexagongrid.fill").font(.system(size: 17, weight: .semibold)).foregroundStyle(LabStyle.cyan)
                }
                Text("STRUCTURE").font(.system(size: 14, weight: .black, design: .rounded)).tracking(1.1)
                Text("AI").font(.system(size: 14, weight: .black, design: .rounded)).foregroundStyle(LabStyle.blue).tracking(1.1)
            }
            Spacer()
            HStack(spacing: 5) {
                StatusDot(color: LabStyle.cyan)
                Text("RESEARCH LAB").font(.system(size: 9, weight: .bold, design: .rounded)).tracking(1)
            }
            .padding(.horizontal, 10).padding(.vertical, 7)
            .background(.white.opacity(0.045), in: Capsule())
        }
        .foregroundStyle(.white)
    }
}

private struct SectionHeading: View {
    let title: String
    let caption: String
    let symbol: String
    var body: some View {
        HStack(alignment: .top, spacing: 10) {
            Image(systemName: symbol).font(.system(size: 14, weight: .semibold)).foregroundStyle(LabStyle.cyan).frame(width: 29, height: 29).background(LabStyle.cyan.opacity(0.10), in: RoundedRectangle(cornerRadius: 9))
            VStack(alignment: .leading, spacing: 3) {
                Text(title).font(.system(size: 16, weight: .bold, design: .rounded))
                Text(caption).font(.system(size: 11)).foregroundStyle(LabStyle.muted)
            }
        }
    }
}

private struct HardwareTile: View {
    let icon: String
    let title: String
    let value: String
    var body: some View {
        VStack(alignment: .leading, spacing: 7) {
            Image(systemName: icon).font(.system(size: 12, weight: .semibold)).foregroundStyle(LabStyle.blue)
            Text(title).font(.system(size: 8, weight: .bold, design: .rounded)).tracking(0.8).foregroundStyle(LabStyle.muted)
            Text(value).font(.system(size: 11, weight: .semibold)).lineLimit(2).minimumScaleFactor(0.75)
        }
        .frame(maxWidth: .infinity, minHeight: 68, alignment: .leading)
        .padding(10).background(LabStyle.panelLight, in: RoundedRectangle(cornerRadius: 12))
    }
}

private struct MiniStat: View {
    let label: String
    let value: String
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(value).font(.system(size: 15, weight: .bold, design: .rounded))
            Text(label).font(.system(size: 9)).foregroundStyle(LabStyle.muted)
        }.frame(maxWidth: .infinity, alignment: .leading).padding(10).background(LabStyle.panelLight, in: RoundedRectangle(cornerRadius: 11))
    }
}

private struct DetailRow: View {
    let title: String
    let value: String
    var body: some View {
        HStack(alignment: .top) {
            Text(title).font(.system(size: 12)).foregroundStyle(LabStyle.muted)
            Spacer()
            Text(value).font(.system(size: 12, weight: .semibold)).multilineTextAlignment(.trailing).lineLimit(2)
        }.padding(.vertical, 11)
        Divider().overlay(LabStyle.line)
    }
}

private struct StatusDot: View {
    let color: Color
    var body: some View {
        Circle().fill(color).frame(width: 7, height: 7).shadow(color: color.opacity(0.55), radius: 5)
    }
}

private struct PrimaryLabButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.system(size: 14, weight: .bold)).foregroundStyle(.black)
            .padding(.horizontal, 14).background(LabStyle.cyan.opacity(configuration.isPressed ? 0.75 : 1), in: RoundedRectangle(cornerRadius: 13))
    }
}

private struct SecondaryLabButton: ButtonStyle {
    func makeBody(configuration: Configuration) -> some View {
        configuration.label.font(.system(size: 14, weight: .semibold)).foregroundStyle(.white)
            .background(LabStyle.panelLight.opacity(configuration.isPressed ? 0.65 : 1), in: RoundedRectangle(cornerRadius: 13))
            .overlay(RoundedRectangle(cornerRadius: 13).stroke(LabStyle.line, lineWidth: 1))
    }
}

private extension View {
    func labCard() -> some View {
        padding(16)
            .background(LinearGradient(colors: [LabStyle.panel, LabStyle.panel.opacity(0.82)], startPoint: .topLeading, endPoint: .bottomTrailing), in: RoundedRectangle(cornerRadius: 20))
            .overlay(RoundedRectangle(cornerRadius: 20).stroke(LabStyle.line, lineWidth: 1))
    }
}

private func pageHeader(_ title: String, subtitle: String) -> some View {
    VStack(alignment: .leading, spacing: 7) {
        Text(title).font(.system(size: 29, weight: .bold, design: .rounded)).tracking(-0.7)
        Text(subtitle).font(.system(size: 13)).foregroundStyle(LabStyle.muted)
    }.frame(maxWidth: .infinity, alignment: .leading).padding(.bottom, 3)
}

private func statusLabel(_ state: String) -> String {
    switch state {
    case "complete": return "Completed"
    case "running": return "Training"
    case "queued": return "Queued"
    case "error": return "Error"
    case "stopped": return "Stopped"
    case "not_trained": return "Not trained"
    case "preparing": return "Preparing"
    case "not_started": return "Not started"
    default: return state.replacingOccurrences(of: "_", with: " ").capitalized
    }
}

private func stateColor(_ state: String) -> Color {
    switch state {
    case "complete": return LabStyle.green
    case "running", "queued", "preparing": return LabStyle.amber
    case "error": return LabStyle.red
    default: return LabStyle.muted
    }
}

private func number(_ value: Any?) -> String {
    guard let value else { return "—" }
    if let number = value as? NSNumber { return NumberFormatter.localizedString(from: number, number: .decimal) }
    return String(describing: value)
}

private func intValue(_ value: Any?) -> Int {
    (value as? NSNumber)?.intValue ?? Int(value as? String ?? "") ?? 0
}

private func stringValue(_ value: Any?) -> String {
    guard let value else { return "—" }
    return String(describing: value)
}

private func memoryValue(_ value: Any?) -> String {
    guard let number = value as? Double else { return "—" }
    return String(format: "%.1f GB", number / 1024)
}

private func documentCount(_ value: Any?) -> String {
    guard let counts = value as? [String: Any] else { return "—" }
    let total = counts.values.reduce(0) { $0 + (($1 as? NSNumber)?.intValue ?? 0) }
    return NumberFormatter.localizedString(from: NSNumber(value: total), number: .decimal)
}
