import AVFoundation

/// Plays the game's sound cues. The page decides what plays and when (gaps, pitch drift, level);
/// this keeps a small pool of voices and plays whatever it's told. Every .wav in the bundle is a cue,
/// loaded once and converted to one format so any voice can play any cue.
final class Sound {
    private static let voiceCount = 14
    private static let format = AVAudioFormat(standardFormatWithSampleRate: 44_100, channels: 1)!

    private let engine = AVAudioEngine()
    private var buffers: [String: AVAudioPCMBuffer] = [:]
    private var voices: [(player: AVAudioPlayerNode, speed: AVAudioUnitVarispeed, level: AVAudioMixerNode)] = []
    private var next = 0

    // the loop's own voice, outside the pool so a pile of cues never cuts it: one loop at a time
    private let bed = (player: AVAudioPlayerNode(), level: AVAudioMixerNode())
    private var bedName: String?
    private var bedFade: Task<Void, Never>?

    init() {
        // ambient: mixes with the player's music, and the ring switch silences it
        try? AVAudioSession.sharedInstance().setCategory(.ambient, mode: .default)

        for url in Bundle.main.urls(forResourcesWithExtension: "wav", subdirectory: nil) ?? [] {
            if let buffer = Self.load(url) {
                buffers[url.deletingPathExtension().lastPathComponent] = buffer
            }
        }

        // voices → bus → limiter → out, so a pile of explosions gets dense instead of clipping
        let bus = AVAudioMixerNode()
        let limiter = AVAudioUnitEffect(audioComponentDescription: AudioComponentDescription(
            componentType: kAudioUnitType_Effect,
            componentSubType: kAudioUnitSubType_PeakLimiter,
            componentManufacturer: kAudioUnitManufacturer_Apple,
            componentFlags: 0, componentFlagsMask: 0))
        engine.attach(bus)
        engine.attach(limiter)
        engine.connect(bus, to: limiter, format: nil)
        engine.connect(limiter, to: engine.mainMixerNode, format: nil)
        bus.outputVolume = 0.9

        for _ in 0..<Self.voiceCount {
            // a player's own volume only reaches a mixer it feeds directly, so each voice gets a level of its own
            let player = AVAudioPlayerNode(), speed = AVAudioUnitVarispeed(), level = AVAudioMixerNode()
            engine.attach(player)
            engine.attach(speed)
            engine.attach(level)
            engine.connect(player, to: speed, format: Self.format)
            engine.connect(speed, to: level, format: Self.format)
            engine.connect(level, to: bus, format: Self.format)
            voices.append((player, speed, level))
        }
        engine.attach(bed.player)
        engine.attach(bed.level)
        engine.connect(bed.player, to: bed.level, format: Self.format)
        engine.connect(bed.level, to: bus, format: Self.format)
        bed.level.outputVolume = 0
        engine.prepare()
    }

    /// `body` is the page's `{ name, gain, rate }`, or `{ name, loop: true, gain, fade }` for a loop.
    func play(_ body: Any) {
        guard let cue = body as? [String: Any],
              let name = cue["name"] as? String else { return }
        let gain = (cue["gain"] as? NSNumber)?.floatValue ?? 1
        if cue["loop"] as? Bool == true {
            loop(name, gain: gain, fade: (cue["fade"] as? NSNumber)?.doubleValue ?? 0.4)
            return
        }
        guard let buffer = buffers[name], start() else { return }
        let rate = (cue["rate"] as? NSNumber)?.floatValue ?? 1

        // round robin: past the pool, the oldest voice is cut for the newest cue
        let voice = voices[next]
        next = (next + 1) % voices.count
        voice.player.stop()
        voice.level.outputVolume = gain
        voice.speed.rate = min(max(rate, 0.25), 4)
        voice.player.scheduleBuffer(buffer)
        voice.player.play()
    }

    /// Fades the loop to `gain`, starting it if it isn't playing; gain 0 fades it out and stops it.
    private func loop(_ name: String, gain: Float, fade: Double) {
        if gain <= 0 {
            guard bedName != nil else { return }
            bedName = nil
            ramp(to: 0, over: fade) { [weak self] in self?.bed.player.stop() }
            return
        }
        guard let buffer = buffers[name], start() else { return }
        if bedName != name {
            bedName = name
            bedFade?.cancel()
            bed.player.stop()
            bed.level.outputVolume = 0
            bed.player.scheduleBuffer(buffer, at: nil, options: .loops)
            bed.player.play()
        }
        ramp(to: gain, over: fade)
    }

    /// Steps the loop's level to `target` at 30 Hz; a newer ramp cancels this one, and its `done` with it.
    private func ramp(to target: Float, over seconds: Double, done: (@MainActor () -> Void)? = nil) {
        bedFade?.cancel()
        let from = bed.level.outputVolume, steps = max(1, Int(seconds * 30))
        bedFade = Task { [weak self] in
            for i in 1...steps {
                try? await Task.sleep(for: .seconds(seconds / Double(steps)))
                guard let self, !Task.isCancelled else { return }
                self.bed.level.outputVolume = from + (target - from) * Float(i) / Float(steps)
            }
            done?()
        }
    }

    /// Lets the hardware go while the game is off screen; the next cue starts it again.
    func pause() {
        bedFade?.cancel()
        bedName = nil
        bed.player.stop()
        bed.level.outputVolume = 0
        guard engine.isRunning else { return }
        for voice in voices { voice.player.stop() }
        engine.pause()
        try? AVAudioSession.sharedInstance().setActive(false, options: .notifyOthersOnDeactivation)
    }

    /// The engine stops on an interruption or a route change, so every cue checks it's running.
    private func start() -> Bool {
        if engine.isRunning { return true }
        do {
            try AVAudioSession.sharedInstance().setActive(true)
            try engine.start()
            return true
        } catch {
            return false
        }
    }

    private static func load(_ url: URL) -> AVAudioPCMBuffer? {
        guard let file = try? AVAudioFile(forReading: url),
              let source = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(file.length)),
              (try? file.read(into: source)) != nil else { return nil }
        if source.format == format { return source }

        guard let converter = AVAudioConverter(from: source.format, to: format) else { return nil }
        converter.downmix = true
        let ratio = format.sampleRate / source.format.sampleRate
        guard let out = AVAudioPCMBuffer(pcmFormat: format, frameCapacity: AVAudioFrameCount(Double(source.frameLength) * ratio) + 1024) else { return nil }
        var fed = false
        var error: NSError?
        converter.convert(to: out, error: &error) { _, status in
            if fed { status.pointee = .endOfStream; return nil }
            fed = true
            status.pointee = .haveData
            return source
        }
        return error == nil ? out : nil
    }
}
