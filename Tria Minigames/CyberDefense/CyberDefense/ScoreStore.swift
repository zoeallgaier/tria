import Foundation

enum ScoreStore {
    private static let key = "bestWaves"

    static var best: Int {
        UserDefaults.standard.integer(forKey: key)
    }

    static func record(_ waves: Int) {
        guard waves > best else { return }
        UserDefaults.standard.set(waves, forKey: key)
    }
}
