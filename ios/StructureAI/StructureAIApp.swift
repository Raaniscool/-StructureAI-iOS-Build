import SwiftUI

@main
struct StructureAIApp: App {
    @StateObject private var service = StructureAIService()

    var body: some Scene {
        WindowGroup {
            ContentView()
                .environmentObject(service)
                .preferredColorScheme(.dark)
        }
    }
}
