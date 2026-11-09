
		const verification = document.getElementById('human-verification');
		const verificationStatus = document.getElementById('verification-status');
		const verificationLabel = document.querySelector('label[for="human-verification"]');
		const form = document.getElementById('forgot-password-form');
		const formStatus = document.getElementById('form-status');

		verification.addEventListener('change', () => {
			const message = verification.checked ? 'Thành công!' : 'Chưa xác minh';
			verificationStatus.textContent = message;
			verificationLabel.textContent = verification.checked ? 'Thành công!' : 'Xác minh bạn là con người';
		});

		form.addEventListener('submit', (event) => {
			event.preventDefault();
			formStatus.hidden = false;
			formStatus.textContent = 'Chức năng gửi email đặt lại mật khẩu chưa được kết nối.';
		});

		(function initMascotVideo() {
			const mascot = document.getElementById('mascotVideo');
			if (!mascot) return;
			mascot.muted = true;
			const tryPlay = () => {
				const promise = mascot.play();
				if (promise !== undefined) {
					promise.catch(() => {
						const onInteract = () => {
							mascot.play();
							document.removeEventListener('click', onInteract);
							document.removeEventListener('touchstart', onInteract);
						};
						document.addEventListener('click', onInteract, { once: true });
						document.addEventListener('touchstart', onInteract, { once: true });
					});
				}
			};
			tryPlay();
		})();
	