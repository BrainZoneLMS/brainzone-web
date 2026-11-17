
// Helper functions for ForgotPasswordPage interactions (mascot video autoplay)
(function initMascotVideo() {
    var mascot = document.getElementById('mascotVideo');
    if (!mascot) return;
    mascot.muted = true;
    var tryPlay = function() {
        var promise = mascot.play();
        if (promise !== undefined) {
            promise.catch(function() {
                var onInteract = function() {
                    mascot.play();
                    document.removeEventListener('click', onInteract);
                    document.removeEventListener('touchstart', onInteract);
                };
                document.addEventListener('click', onInteract, { once: true });
                document.addEventListener('touchstart', onInteract, { once: true });
            });
        }
    };
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', tryPlay);
    } else {
        tryPlay();
    }
})();
