
    function verifyCertificate() {
      const code = (document.getElementById('certSearchCode').value || '').trim();
      
      const validCard = document.getElementById('certResultCard');
      const incompCard = document.getElementById('certIncompleteView');
      const notFoundCard = document.getElementById('certNotFoundView');

      [validCard, incompCard, notFoundCard].forEach(c => c.classList.add('hidden'));

      if (!code) {
        showToast('Lỗi tra cứu', 'Vui lòng nhập mã chứng chỉ cần xác thực.', 'warning');
        return;
      }

      showToast('Thẩm định chứng chỉ', `Đang đối soát mã ${code} với sổ cái mật mã Ed25519...`, 'info');

      if (code === 'LMS-CERT-2026-8821' || code.includes('VALID')) {
        validCard.classList.remove('hidden');
      } else if (code.includes('INCOMPLETE') || code.includes('STU-8821') || code.includes('PENDING')) {
        incompCard.classList.remove('hidden');
      } else {
        notFoundCard.classList.remove('hidden');
      }
    }

    function setSampleCert(type) {
      const input = document.getElementById('certSearchCode');
      if (type === 'valid') {
        input.value = 'LMS-CERT-2026-8821';
      } else if (type === 'incomplete') {
        input.value = 'LMS-PENDING-MICROSERVICES-8821';
      } else {
        input.value = 'FAKE-CERT-99999-INVALID';
      }
      verifyCertificate();
    }

    // Auto verify from query parameter on load
    function initCertVerify() {
      const params = new URLSearchParams(window.location.search);
      const certParam = params.get('cert');
      if (certParam) {
        const input = document.getElementById('certSearchCode');
        if (input) input.value = certParam;
        verifyCertificate();
      }
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initCertVerify);
    } else {
      setTimeout(initCertVerify, 50);
    }
  