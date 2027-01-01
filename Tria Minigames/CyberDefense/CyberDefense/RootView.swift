import SwiftUI

struct RootView: View {
    @Environment(\.scenePhase) private var scenePhase
    @State private var isReady = false

    var body: some View {
        ZStack {
            Color(.ink)
                .ignoresSafeArea()

            GameView(isActive: scenePhase == .active) {
                reveal()
            }
            .ignoresSafeArea()
            .opacity(isReady ? 1 : 0)

            if !isReady {
                SplashView()
                    .transition(.opacity)
            }
        }
        .statusBarHidden()
        .persistentSystemOverlays(.hidden)
        .defersSystemGestures(on: .bottom)
        .preferredColorScheme(.dark)
        .task {
            try? await Task.sleep(for: .seconds(4))
            reveal()
        }
    }

    private func reveal() {
        guard !isReady else { return }
        withAnimation(.easeOut(duration: 0.4)) {
            isReady = true
        }
    }
}

#Preview {
    RootView()
}
