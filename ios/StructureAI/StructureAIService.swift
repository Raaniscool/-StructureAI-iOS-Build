import Foundation
import Security
import SwiftUI

@MainActor
final class StructureAIService: ObservableObject {
    @Published var isConnected = false
    @Published var isLoading = false
    @Published var isWorking = false
    @Published var statusMessage = "Connect to a StructureAI worker to get started."
    @Published var lastError: String?
    @Published var hardware: [String: Any] = [:]
    @Published var models: [String: [String: Any]] = [:]
    @Published var suite: [String: Any] = [:]
    @Published var dataset: [String: Any] = [:]
    @Published var datasetReady = false
    @Published var jobActive = false
    @Published var activeKind: String?
    @Published var logLines: [String] = []
    @Published var compareResults: [[String: Any]] = []
    @Published var isGenerating = false

    @Published var serverURL: String {
        didSet { UserDefaults.standard.set(serverURL, forKey: "structureai.serverURL") }
    }

    private var token: String

    init() {
        serverURL = UserDefaults.standard.string(forKey: "structureai.serverURL") ?? ""
        token = KeychainToken.load() ?? ""
    }

    var hasCredentials: Bool { !serverURL.isEmpty && !token.isEmpty }

    func connect(url: String, accessToken: String) async {
        let cleanedURL = url.trimmingCharacters(in: .whitespacesAndNewlines)
            .trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        let cleanedToken = accessToken.trimmingCharacters(in: .whitespacesAndNewlines)
        guard let parsed = URL(string: cleanedURL),
              ["https", "http"].contains(parsed.scheme?.lowercased() ?? ""),
              parsed.host != nil else {
            lastError = "Enter a valid worker URL, including https://."
            return
        }
        guard !cleanedToken.isEmpty else {
            lastError = "Enter the dashboard access token."
            return
        }

        serverURL = cleanedURL
        token = cleanedToken
        KeychainToken.save(cleanedToken)
        await refresh()
    }

    func refresh() async {
        guard hasCredentials else {
            isConnected = false
            statusMessage = "Add your worker URL and access token in Settings."
            return
        }
        guard !isLoading else { return }
        isLoading = true
        defer { isLoading = false }

        do {
            _ = try await request(path: "/api/health", authorized: false)
            let status = try await request(path: "/api/status")
            hardware = try await request(path: "/api/worker-info")
            let logs = try await request(path: "/api/logs?lines=80")
            models = status["models"] as? [String: [String: Any]] ?? [:]
            suite = status["suite"] as? [String: Any] ?? [:]
            dataset = status["data"] as? [String: Any] ?? [:]
            datasetReady = status["dataset_ready"] as? Bool ?? false
            jobActive = status["active"] as? Bool ?? false
            activeKind = status["active_kind"] as? String
            logLines = logs["lines"] as? [String] ?? []
            isConnected = true
            lastError = nil
            statusMessage = jobActive
                ? "Worker online · \((activeKind ?? "job").replacingOccurrences(of: "-", with: " ")) active"
                : "Worker online and ready."
        } catch {
            isConnected = false
            lastError = error.localizedDescription
            statusMessage = "Could not reach the worker."
        }
    }

    func prepareDataset() async {
        await runAction(path: "/api/prepare-data", body: [
            "max_docs": 10000,
            "max_source_tokens": 0,
            "vocab_size": 16000
        ], success: "Dataset preparation started.")
    }

    func trainSmokeSuite() async {
        await runAction(path: "/api/train-suite", body: [
            "profile": "smoke",
            "tokens": 100000,
            "batch_size": 2,
            "sequence_length": 128
        ], success: "Six-model smoke training started.")
    }

    func stopJob() async {
        await runAction(path: "/api/stop", body: [:], success: "Stop request sent.")
    }

    func compareModels(prompt: String) async {
        let cleanedPrompt = prompt.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !cleanedPrompt.isEmpty, !isGenerating else { return }
        isGenerating = true
        defer { isGenerating = false }
        do {
            let result = try await request(path: "/api/compare-generation", method: "POST", body: [
                "prompt": cleanedPrompt,
                "max_new_tokens": 60,
                "temperature": 0.8
            ])
            compareResults = result["results"] as? [[String: Any]] ?? []
            lastError = nil
        } catch {
            lastError = error.localizedDescription
        }
    }

    private func runAction(path: String, body: [String: Any], success: String) async {
        guard !isWorking else { return }
        isWorking = true
        defer { isWorking = false }
        do {
            _ = try await request(path: path, method: "POST", body: body)
            statusMessage = success
            lastError = nil
            await refresh()
        } catch {
            lastError = error.localizedDescription
            statusMessage = "Action could not be completed."
        }
    }

    private func request(path: String, method: String = "GET",
                         body: [String: Any]? = nil,
                         authorized: Bool = true) async throws -> [String: Any] {
        let root = serverURL.trimmingCharacters(in: CharacterSet(charactersIn: "/"))
        guard let url = URL(string: root + path) else {
            throw WorkerError.message("The worker URL is invalid.")
        }
        var request = URLRequest(url: url)
        request.httpMethod = method
        request.timeoutInterval = 30
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if authorized {
            request.setValue("Bearer \(token)", forHTTPHeaderField: "Authorization")
        }
        if let body {
            request.setValue("application/json", forHTTPHeaderField: "Content-Type")
            request.httpBody = try JSONSerialization.data(withJSONObject: body)
        }

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else {
            throw WorkerError.message("The worker returned an invalid response.")
        }
        let payload = (try? JSONSerialization.jsonObject(with: data)) as? [String: Any] ?? [:]
        guard (200..<300).contains(http.statusCode) else {
            let detail = payload["detail"] as? String ?? "Worker request failed (HTTP \(http.statusCode))."
            throw WorkerError.message(detail)
        }
        return payload
    }
}

private enum WorkerError: LocalizedError {
    case message(String)
    var errorDescription: String? {
        if case let .message(text) = self { return text }
        return "An unknown worker error occurred."
    }
}

private enum KeychainToken {
    private static let service = "com.raan.structureai"
    private static let account = "worker-access-token"

    static func load() -> String? {
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account,
            kSecReturnData as String: true,
            kSecMatchLimit as String: kSecMatchLimitOne
        ]
        var result: CFTypeRef?
        guard SecItemCopyMatching(query as CFDictionary, &result) == errSecSuccess,
              let data = result as? Data else { return nil }
        return String(data: data, encoding: .utf8)
    }

    static func save(_ value: String) {
        let data = Data(value.utf8)
        let query: [String: Any] = [
            kSecClass as String: kSecClassGenericPassword,
            kSecAttrService as String: service,
            kSecAttrAccount as String: account
        ]
        let update = [kSecValueData as String: data]
        if SecItemCopyMatching(query as CFDictionary, nil) == errSecSuccess {
            SecItemUpdate(query as CFDictionary, update as CFDictionary)
        } else {
            var insert = query
            insert[kSecValueData as String] = data
            insert[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlockThisDeviceOnly
            SecItemAdd(insert as CFDictionary, nil)
        }
    }
}
