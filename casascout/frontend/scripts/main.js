import { AuthManager } from './auth.js';

document.addEventListener('DOMContentLoaded', function() {
    const authManager = new AuthManager();
    authManager.init();
});

// Handle browser back button
window.addEventListener('popstate', function(event) {
    const authModal = document.getElementById('authModal');
    const accountModal = document.getElementById('accountTypeModal');
    const successModal = document.getElementById('successModal');
    
    if (authModal && authModal.classList.contains('active')) {
        // If auth modal is open, go back to account type selection
        authModal.classList.remove('active');
        if (accountModal) accountModal.classList.add('active');
        event.preventDefault();
    } else if (successModal && successModal.classList.contains('active')) {
        // If success modal is open, go back to previous step
        successModal.classList.remove('active');
        if (authModal) authModal.classList.add('active');
        event.preventDefault();
    }
});

// Add history states when modals change
function addHistoryState() {
    if (typeof history !== 'undefined' && history.pushState) {
        history.pushState({ modal: 'open' }, '', '');
    }
}

// Override modal show functions to add history states
const originalShowAuthModal = AuthManager.prototype.showAuthModal;
AuthManager.prototype.showAuthModal = function() {
    addHistoryState();
    return originalShowAuthModal.call(this);
};

const originalShowSuccess = AuthManager.prototype.showSuccess;
AuthManager.prototype.showSuccess = function() {
    addHistoryState();
    return originalShowSuccess.call(this);
};
