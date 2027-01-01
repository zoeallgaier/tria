import SwiftUI

struct SplashView: View {
    @State private var isShown = false
    @State private var isPulsing = false

    var body: some View {
        VStack(spacing: 22) {
            TileDiamond()
                .fill(Color(.userPurple))
                .frame(width: 32, height: 16)
                .opacity(isPulsing ? 1 : 0.45)

            Text("CyberDefense")
                .font(.custom("Michroma", size: 13, relativeTo: .headline))
                .textCase(.uppercase)
                .tracking(13 * 0.18)
                .foregroundStyle(Color(.parchment))
        }
        .opacity(isShown ? 1 : 0)
        .accessibilityElement(children: .combine)
        .accessibilityLabel("CyberDefense, loading")
        .onAppear {
            withAnimation(.easeOut(duration: 0.3)) { isShown = true }
            withAnimation(.easeInOut(duration: 0.9).repeatForever()) { isPulsing = true }
        }
    }
}

private nonisolated struct TileDiamond: Shape {
    func path(in rect: CGRect) -> Path {
        Path { p in
            p.move(to: CGPoint(x: rect.midX, y: rect.minY))
            p.addLine(to: CGPoint(x: rect.maxX, y: rect.midY))
            p.addLine(to: CGPoint(x: rect.midX, y: rect.maxY))
            p.addLine(to: CGPoint(x: rect.minX, y: rect.midY))
            p.closeSubpath()
        }
    }
}

#Preview {
    SplashView()
        .frame(maxWidth: .infinity, maxHeight: .infinity)
        .background(Color(.ink))
}
