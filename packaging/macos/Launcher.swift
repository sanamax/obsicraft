import AppKit
import Foundation
import Darwin

final class AppDelegate: NSObject, NSApplicationDelegate {
    private var server: Process?
    private var timer: Timer?
    private var quitSignal: DispatchSourceSignal?
    private var attempts = 0
    private var stopping = false
    private var window: NSWindow!
    private var status: NSTextField!
    private let address = URL(string: "http://localhost:4173")!
    private var log: FileHandle?
    private let testing = ProcessInfo.processInfo.environment["OBSICRAFT_SMOKE_TEST"] == "1"

    func applicationDidFinishLaunching(_ notification: Notification) {
        let menu = NSMenu()
        let item = NSMenuItem()
        menu.addItem(item)
        let appMenu = NSMenu()
        appMenu.addItem(withTitle: "Завершить Obsicraft", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        item.submenu = appMenu
        NSApp.mainMenu = menu

        window = NSWindow(contentRect: NSRect(x: 0, y: 0, width: 540, height: 230),
                          styleMask: [.titled, .closable, .miniaturizable], backing: .buffered, defer: false)
        window.title = "Obsicraft"
        window.isReleasedWhenClosed = false
        let heading = NSTextField(labelWithString: "Obsicraft · ваш второй мозг")
        heading.font = .systemFont(ofSize: 21, weight: .semibold)
        heading.frame = NSRect(x: 24, y: 176, width: 490, height: 30)
        window.contentView?.addSubview(heading)
        status = NSTextField(wrappingLabelWithString: "Запуск локального сервера…")
        status.frame = NSRect(x: 24, y: 80, width: 490, height: 80)
        window.contentView?.addSubview(status)
        let open = NSButton(title: "Открыть в браузере", target: self, action: #selector(openBrowser))
        open.frame = NSRect(x: 24, y: 24, width: 200, height: 34)
        window.contentView?.addSubview(open)
        let quit = NSButton(title: "Остановить и выйти", target: NSApp, action: #selector(NSApplication.terminate(_:)))
        quit.frame = NSRect(x: 290, y: 24, width: 225, height: 34)
        window.contentView?.addSubview(quit)
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps: true)
        signal(SIGTERM, SIG_IGN)
        quitSignal = DispatchSource.makeSignalSource(signal: SIGTERM, queue: .main)
        quitSignal?.setEventHandler { NSApp.terminate(nil) }
        quitSignal?.resume()
        startServer()
    }

    private func fail(_ text: String) {
        timer?.invalidate()
        status.stringValue = text
        if testing {
            fputs("Obsicraft test failure: \(text)\n", stderr)
            NSApp.terminate(nil)
        }
    }

    private func startServer() {
        guard let resources = Bundle.main.resourceURL else { fail("Не найдены файлы приложения."); return }
        do {
            let logDir = FileManager.default.homeDirectoryForCurrentUser.appendingPathComponent("Library/Logs/Obsicraft", isDirectory: true)
            try FileManager.default.createDirectory(at: logDir, withIntermediateDirectories: true)
            let logURL = logDir.appendingPathComponent("server.log")
            FileManager.default.createFile(atPath: logURL.path, contents: nil)
            log = try FileHandle(forWritingTo: logURL)
            let process = Process()
            process.executableURL = resources.appendingPathComponent("runtime/node")
            process.arguments = [resources.appendingPathComponent("server.mjs").path]
            process.currentDirectoryURL = resources
            var environment = ProcessInfo.processInfo.environment
            environment["OBSICRAFT_HOST"] = "127.0.0.1"
            environment["OBSICRAFT_PORT"] = "4173"
            process.environment = environment
            process.standardOutput = log
            process.standardError = log
            process.terminationHandler = { [weak self] process in
                DispatchQueue.main.async {
                    guard let self = self, !self.stopping else { return }
                    self.fail("Сервер остановлен (код \(process.terminationStatus)). Порт 4173 может быть занят другой копией Obsicraft. Закройте её и откройте приложение снова. Журнал: ~/Library/Logs/Obsicraft/server.log")
                }
            }
            server = process
            try process.run()
            timer = Timer.scheduledTimer(withTimeInterval: 0.25, repeats: true) { [weak self] _ in self?.checkReady() }
        } catch {
            fail("Не удалось запустить сервер: \(error.localizedDescription)")
        }
    }

    private func checkReady() {
        attempts += 1
        guard server?.isRunning == true else { return }
        if attempts > 80 { fail("Сервер не ответил. Перезапустите приложение; подробности в ~/Library/Logs/Obsicraft/server.log."); return }
        var request = URLRequest(url: address)
        request.timeoutInterval = 1
        URLSession.shared.dataTask(with: request) { [weak self] data, response, _ in
            DispatchQueue.main.async {
                guard let self = self, self.timer?.isValid == true, self.server?.isRunning == true,
                      (response as? HTTPURLResponse)?.statusCode == 200,
                      let data = data, String(data: data, encoding: .utf8)?.contains("Obsicraft") == true else { return }
                self.timer?.invalidate()
                self.status.stringValue = "Сервер работает: http://localhost:4173\nОставьте Obsicraft открытым — окно можно свернуть.\nПри завершении приложения сервер остановится."
                if self.testing {
                    if let path = ProcessInfo.processInfo.environment["OBSICRAFT_TEST_READY_FILE"] {
                        try? "ready".write(toFile: path, atomically: true, encoding: .utf8)
                    }
                } else {
                    self.openBrowser()
                }
            }
        }.resume()
    }

    @objc private func openBrowser() {
        guard server?.isRunning == true else { status.stringValue = "Сервер не работает. Перезапустите Obsicraft."; return }
        NSWorkspace.shared.open(address)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { return true }
    func applicationShouldTerminate(_ sender: NSApplication) -> NSApplication.TerminateReply {
        stopping = true
        timer?.invalidate()
        if let server = server, server.isRunning { server.terminate(); server.waitUntilExit() }
        try? log?.close()
        return .terminateNow
    }
}
let application = NSApplication.shared
let delegate = AppDelegate()
application.delegate = delegate
application.setActivationPolicy(.regular)
application.run()
