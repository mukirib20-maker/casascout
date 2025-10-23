import { supabase } from './supabase.js';

class AuthManager {
    constructor() {
        this.currentStep = 1;
        this.totalSteps = 5;
        this.accountType = null;
        this.isLogin = false;
        this.userData = {};
    }

    init() {
        this.bindEvents();
        this.checkAuthState();
        // Initialize in signup mode
        this.toggleAuthMode();
    }

    bindEvents() {
        // Account type selection
        document.getElementById('tenantBtn').addEventListener('click', () => this.setAccountType('tenant'));
        document.getElementById('lessorBtn').addEventListener('click', () => this.setAccountType('lessor'));
        
        // Password toggle
        document.getElementById('togglePassword').addEventListener('click', () => this.togglePasswordVisibility());
        
        // Auth mode toggle
        document.getElementById('switchToLogin').addEventListener('click', (e) => {
            e.preventDefault();
            this.toggleAuthMode();
        });
        
        // Form submission
        document.getElementById('authForm').addEventListener('submit', (e) => this.handleAuthSubmit(e));
        
        // Social auth
        document.getElementById('googleAuth').addEventListener('click', () => this.signInWithGoogle());
        document.getElementById('microsoftAuth').addEventListener('click', () => this.signInWithMicrosoft());
        
        // Continue to search
        document.getElementById('continueBtn').addEventListener('click', () => {
            window.location.href = 'search.html';
        });
    }

    setAccountType(type) {
        this.accountType = type;
        console.log('Account type set to:', type);
        this.showAuthModal();
    }

    showAuthModal() {
        document.getElementById('accountTypeModal').classList.remove('active');
        document.getElementById('authModal').classList.add('active');
        this.updateProgress();
    }

    toggleAuthMode() {
        this.isLogin = !this.isLogin;
        const phoneGroup = document.querySelector('.phone-group');
        const confirmPasswordGroup = document.getElementById('confirmPasswordGroup');
        const submitBtn = document.getElementById('submitBtn');
        const authTitle = document.getElementById('authTitle');
        const authSwitch = document.querySelector('.auth-switch');
        
        if (this.isLogin) {
            // Login mode - hide phone and confirm password
            phoneGroup.style.display = 'none';
            confirmPasswordGroup.style.display = 'none';
            submitBtn.textContent = 'Log in';
            authTitle.textContent = 'Log in to CasaScout';
            authSwitch.innerHTML = 'Don\'t have an account? <a href="#" id="switchToLogin">Sign up</a>';
        } else {
            // Sign up mode - show phone and confirm password
            phoneGroup.style.display = 'block';
            confirmPasswordGroup.style.display = 'block';
            submitBtn.textContent = 'Continue';
            authTitle.textContent = 'Sign up for CasaScout';
            authSwitch.innerHTML = 'Already have an account? <a href="#" id="switchToLogin">Log in</a>';
        }
        
        // Re-bind the switch event listener
        const newSwitchLink = document.getElementById('switchToLogin');
        if (newSwitchLink) {
            newSwitchLink.addEventListener('click', (e) => {
                e.preventDefault();
                this.toggleAuthMode();
            });
        }
    }

    togglePasswordVisibility() {
        const passwordInput = document.getElementById('password');
        const icon = document.querySelector('#togglePassword i');
        
        if (passwordInput.type === 'password') {
            passwordInput.type = 'text';
            icon.classList.remove('fa-eye');
            icon.classList.add('fa-eye-slash');
        } else {
            passwordInput.type = 'password';
            icon.classList.remove('fa-eye-slash');
            icon.classList.add('fa-eye');
        }
    }

    async handleAuthSubmit(e) {
        e.preventDefault();
        console.log('Form submitted');
        
        const email = document.getElementById('email').value;
        const password = document.getElementById('password').value;
        const phone = this.isLogin ? null : document.getElementById('phone').value;

        // Validation
        if (!email || !password) {
            this.showToast('Please fill in all required fields', 'error');
            return;
        }

        if (!this.isLogin) {
            const confirmPassword = document.getElementById('confirmPassword').value;
            if (password !== confirmPassword) {
                this.showToast('Passwords do not match', 'error');
                return;
            }
            if (!phone) {
                this.showToast('Phone number is required', 'error');
                return;
            }
        }

        try {
            if (this.isLogin) {
                await this.login(email, password);
            } else {
                await this.signUp(email, password, phone);
            }
        } catch (error) {
            console.error('Auth error:', error);
            this.showToast(error.message, 'error');
        }
    }

    async signUp(email, password, phone) {
        console.log('Signing up:', email);
        const { data, error } = await supabase.auth.signUp({
            email,
            password,
            options: {
                data: {
                    phone,
                    account_type: this.accountType
                }
            }
        });

        if (error) {
            console.error('Signup error:', error);
            throw error;
        }

        console.log('Signup successful:', data);
        this.userData = { ...data.user, email, phone, accountType: this.accountType };
        this.showToast('Account created successfully!');
        
        // Save to profiles table
        await this.saveUserProfile(data.user, phone);
        
        this.nextStep();
    }

    async login(email, password) {
        console.log('Logging in:', email);
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password
        });

        if (error) {
            console.error('Login error:', error);
            throw error;
        }

        console.log('Login successful:', data);
        this.userData = data.user;
        this.showToast('Logged in successfully!');
        this.nextStep();
    }

    async saveUserProfile(user, phone) {
        try {
            const { error } = await supabase
                .from('profiles')
                .upsert({
                    id: user.id,
                    account_type: this.accountType,
                    email: user.email,
                    phone: phone,
                    created_at: new Date()
                });

            if (error) {
                console.error('Error saving profile:', error);
                throw error;
            }
            console.log('Profile saved successfully');
        } catch (error) {
            console.error('Failed to save profile:', error);
        }
    }

    async signInWithGoogle() {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'google',
            options: {
                redirectTo: `${window.location.origin}/search.html`
            }
        });

        if (error) {
            this.showToast('Google sign in failed: ' + error.message, 'error');
        }
    }

    async signInWithMicrosoft() {
        const { error } = await supabase.auth.signInWithOAuth({
            provider: 'azure',
            options: {
                redirectTo: `${window.location.origin}/search.html`,
                scopes: 'email'
            }
        });

        if (error) {
            this.showToast('Microsoft sign in failed: ' + error.message, 'error');
        }
    }

    nextStep() {
        this.currentStep++;
        this.updateProgress();
        
        if (this.accountType === 'tenant') {
            this.loadTenantStep();
        } else {
            // For lessor, skip to success for now
            this.showSuccess();
        }
    }

    updateProgress() {
        const progress = document.getElementById('progress');
        const stepCounter = document.getElementById('currentStep');
        
        if (progress) {
            progress.style.width = `${(this.currentStep / this.totalSteps) * 100}%`;
        }
        if (stepCounter) {
            stepCounter.textContent = this.currentStep;
        }
    }

    loadTenantStep() {
        const authStep1 = document.getElementById('authStep1');
        
        if (this.currentStep === 2) {
            authStep1.innerHTML = `
                <div class="progress-container">
                    <div class="progress-bar">
                        <div class="progress" id="progress"></div>
                    </div>
                    <span class="step-counter">Step <span id="currentStep">2</span>/5</span>
                </div>
                <h2>What type of unit are you looking for?</h2>
                <p>Select your preferred unit type</p>
                <div class="unit-type-grid">
                    <button class="unit-type-btn" data-type="bedsitter">Bedsitter</button>
                    <button class="unit-type-btn" data-type="single-room">Single Room</button>
                    <button class="unit-type-btn" data-type="one-bedroom">One Bedroom</button>
                    <button class="unit-type-btn" data-type="two-bedroom">Two Bedroom</button>
                    <button class="unit-type-btn" data-type="three-bedroom">Three Bedroom</button>
                    <button class="unit-type-btn" data-type="double-room">Double Room</button>
                    <button class="unit-type-btn" data-type="bnb">BNBs</button>
                    <button class="unit-type-btn" data-type="hostel">Hostels</button>
                    <button class="unit-type-btn" data-type="business-stall">Business Stalls</button>
                </div>
                <button class="btn-primary" id="continueUnitType">Continue</button>
            `;
            
            this.updateProgress();
            this.bindUnitTypeSelection();
        } else if (this.currentStep === 3) {
            authStep1.innerHTML = `
                <div class="progress-container">
                    <div class="progress-bar">
                        <div class="progress" id="progress"></div>
                    </div>
                    <span class="step-counter">Step <span id="currentStep">3</span>/5</span>
                </div>
                <h2>What's your budget range?</h2>
                <p>Select your monthly budget in KSH</p>
                <div class="budget-grid">
                    <button class="budget-btn" data-min="3000" data-max="7000">KSH 3K-7K</button>
                    <button class="budget-btn" data-min="8000" data-max="12000">KSH 8K-12K</button>
                    <button class="budget-btn" data-min="13000" data-max="17000">KSH 13K-17K</button>
                    <button class="budget-btn" data-min="18000" data-max="24000">KSH 18K-24K</button>
                    <button class="budget-btn" data-min="25000" data-max="32000">KSH 25K-32K</button>
                    <button class="budget-btn" data-min="33000" data-max="54000">KSH 33K-54K</button>
                </div>
                <button class="btn-primary" id="continueBudget">Continue</button>
            `;
            
            this.updateProgress();
            this.bindBudgetSelection();
        } else if (this.currentStep === 4) {
            this.saveTenantPreferences();
        }
    }

    bindUnitTypeSelection() {
        const buttons = document.querySelectorAll('.unit-type-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.getElementById('continueUnitType').addEventListener('click', () => {
            const selected = document.querySelector('.unit-type-btn.selected');
            if (selected) {
                this.userData.preferredUnitTypes = [selected.dataset.type];
                this.nextStep();
            } else {
                this.showToast('Please select a unit type', 'error');
            }
        });
    }

    bindBudgetSelection() {
        const buttons = document.querySelectorAll('.budget-btn');
        buttons.forEach(btn => {
            btn.addEventListener('click', () => {
                buttons.forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
            });
        });

        document.getElementById('continueBudget').addEventListener('click', () => {
            const selected = document.querySelector('.budget-btn.selected');
            if (selected) {
                this.userData.budgetMin = parseInt(selected.dataset.min);
                this.userData.budgetMax = parseInt(selected.dataset.max);
                this.nextStep();
            } else {
                this.showToast('Please select a budget range', 'error');
            }
        });
    }

    async saveTenantPreferences() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            
            if (user) {
                // Save preferences
                const { error: prefError } = await supabase
                    .from('tenant_preferences')
                    .upsert({
                        user_id: user.id,
                        unit_types: this.userData.preferredUnitTypes,
                        budget_min: this.userData.budgetMin,
                        budget_max: this.userData.budgetMax
                    });

                if (prefError) throw prefError;

                this.showSuccess();
            }
        } catch (error) {
            console.error('Error saving preferences:', error);
            this.showToast('Error saving preferences: ' + error.message, 'error');
        }
    }

    showSuccess() {
        document.getElementById('authModal').classList.remove('active');
        document.getElementById('successModal').classList.add('active');
        this.showToast('Setup successful!');
    }

    showToast(message, type = 'success') {
        // Create toast if it doesn't exist
        let toast = document.getElementById('toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'toast';
            toast.innerHTML = '<span id="toastMessage"></span>';
            document.body.appendChild(toast);
        }
        
        const toastMessage = document.getElementById('toastMessage');
        if (toastMessage) {
            toastMessage.textContent = message;
        }
        
        toast.className = `toast ${type}`;
        toast.classList.add('show');
        
        setTimeout(() => {
            toast.classList.remove('show');
        }, 4000);
    }

    async checkAuthState() {
        try {
            const { data: { user } } = await supabase.auth.getUser();
            if (user) {
                console.log('User already logged in:', user);
                // User is already logged in, redirect to search
                window.location.href = 'search.html';
            }
        } catch (error) {
            console.error('Error checking auth state:', error);
        }
    }
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    const authManager = new AuthManager();
    authManager.init();
    window.authManager = authManager; // Make it globally available for debugging
});