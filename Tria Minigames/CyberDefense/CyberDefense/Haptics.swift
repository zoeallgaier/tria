import UIKit

final class Haptics {
    private let selection: UISelectionFeedbackGenerator
    private let light: UIImpactFeedbackGenerator
    private let medium: UIImpactFeedbackGenerator
    private let rigid: UIImpactFeedbackGenerator
    private let soft: UIImpactFeedbackGenerator
    private let heavy: UIImpactFeedbackGenerator
    private let notification: UINotificationFeedbackGenerator
    private var lastImpact = ContinuousClock.now

    init(view: UIView) {
        selection = UISelectionFeedbackGenerator(view: view)
        light = UIImpactFeedbackGenerator(style: .light, view: view)
        medium = UIImpactFeedbackGenerator(style: .medium, view: view)
        rigid = UIImpactFeedbackGenerator(style: .rigid, view: view)
        soft = UIImpactFeedbackGenerator(style: .soft, view: view)
        heavy = UIImpactFeedbackGenerator(style: .heavy, view: view)
        notification = UINotificationFeedbackGenerator(view: view)
    }

    func play(_ kind: String) {
        switch kind {
        case "select": selection.selectionChanged()
        case "pick": light.impactOccurred()
        case "place": medium.impactOccurred()
        case "arm": rigid.impactOccurred()
        case "deny": soft.impactOccurred(intensity: 0.6)
        case "impact": throttledImpact()
        case "burst": heavy.impactOccurred()
        case "emp": heavy.impactOccurred(intensity: 1)
        case "wave": notification.notificationOccurred(.warning)
        case "held": notification.notificationOccurred(.success)
        case "lost": notification.notificationOccurred(.error)
        default: break
        }
    }

    private func throttledImpact() {
        let now = ContinuousClock.now
        guard now - lastImpact > .milliseconds(80) else { return }
        lastImpact = now
        soft.impactOccurred(intensity: 0.7)
    }
}
