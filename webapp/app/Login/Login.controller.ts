import BaseController from "../../controller/BaseController.controller";
import JSONModel from "sap/ui/model/json/JSONModel";
import { Apis } from "../../shared/apis";

interface LoginModel {
    email: string;
    password: string;
    errorMessage: string;
}

/**
 * Login Controller
 * @namespace timeTracking.monitor.app.Login
 */
export default class LoginController extends BaseController {

    public onInit(): void {
        // Initialize login model
        const loginModel = new JSONModel<LoginModel>({
            email: "",
            password: "",
            errorMessage: ""
        });
        this.setViewModel(loginModel, "login");

        // Check if already logged in
        this.getRouter().getRoute("RouteLogin")?.attachPatternMatched(this.onRouteMatched, this);
    }

    private onRouteMatched(): void {
        // If already authenticated, redirect to home
        if (Apis.isAuthenticated()) {
            const userInfo = Apis.getStoredUserInfo();
            if (userInfo) {
                this.getAppModel().setProperty("/currentUser", userInfo);
                this.getAppModel().setProperty("/isLoggedIn", true);
                this.getAppModel().setProperty("/roles", userInfo.roles || []);
                this.navTo("RouteHome");
            }
        }
    }

    public async onLogin(): Promise<void> {
        const loginModel = this.getViewModel("login");
        const email = loginModel.getProperty("/email");
        const password = loginModel.getProperty("/password");

        // Clear previous error
        loginModel.setProperty("/errorMessage", "");

        // Validate input
        if (!email || !password) {
            loginModel.setProperty("/errorMessage", "Please enter both email and password");
            return;
        }

        try {
            this.setBusy(true);

            const result = await Apis.login(email, password);

            if (result.success && result.user) {
                // Update app model with user info
                this.getAppModel().setProperty("/currentUser", result.user);
                this.getAppModel().setProperty("/isLoggedIn", true);
                this.getAppModel().setProperty("/roles", result.user.roles || []);

                // Clear login form
                loginModel.setProperty("/email", "");
                loginModel.setProperty("/password", "");

                // Navigate to home
                this.navTo("RouteHome");

                this.showMessageToast(`Welcome, ${result.user.name}!`);
            } else {
                loginModel.setProperty("/errorMessage", result.message || "Login failed");
            }
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : "An unexpected error occurred";
            loginModel.setProperty("/errorMessage", errorMessage);
        } finally {
            this.setBusy(false);
        }
    }
}
