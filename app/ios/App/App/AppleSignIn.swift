import AuthenticationServices
import Capacitor

/// Opens the phone's own "Sign in with Apple" window. Used by app/src/native.js.
/// JavaScript: AppleSignIn.signIn({ nonce }) -> { token }
class AppleSignIn: CAPInstancePlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    let identifier = "AppleSignIn"
    let jsName = "AppleSignIn"
    let pluginMethods: [CAPPluginMethod] = [CAPPluginMethod(name: "signIn", returnType: CAPPluginReturnPromise)]

    private var call: CAPPluginCall?
    private var controller: ASAuthorizationController?

    @objc func signIn(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard self.call == nil else { return call.reject("Apple sign-in is already open") }
            self.call = call
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = [.email]
            request.nonce = call.getString("nonce")
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.controller = controller
            controller.performRequests()
        }
    }

    func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        bridge?.viewController?.view.window ?? ASPresentationAnchor()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        if let apple = authorization.credential as? ASAuthorizationAppleIDCredential,
           let data = apple.identityToken, let token = String(data: data, encoding: .utf8) {
            call?.resolve(["token": token])
        } else {
            call?.reject("Apple did not send a sign-in token")
        }
        finish()
    }

    func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        let cancelled = (error as? ASAuthorizationError)?.code == .canceled
        call?.reject(cancelled ? "cancelled" : error.localizedDescription)
        finish()
    }

    private func finish() {
        call = nil
        controller = nil
    }
}
