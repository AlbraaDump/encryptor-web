let currentLang = 'ar';
let isDark = false;

window.onload = function () {
  const savedLang = localStorage.getItem('lang');
  const savedDark = localStorage.getItem('dark');

  currentLang = savedLang === 'en' ? 'en' : 'ar';
  isDark = savedDark === 'true';

  document.getElementById('langToggle').checked = currentLang === 'ar';
  document.getElementById('darkToggle').checked = isDark;

  if (isDark) document.body.classList.add('dark-mode');

  switchLanguage();
  toggleDarkMode();
};

document.getElementById('langToggle').addEventListener('change', switchLanguage);
document.getElementById('darkToggle').addEventListener('change', toggleDarkMode);
document.getElementById('btnEncrypt').addEventListener('click', encrypt);
document.getElementById('btnDecrypt').addEventListener('click', decrypt);
document.getElementById('btnDownloadEnc').addEventListener('click', downloadEncrypted);
document.getElementById('btnDownloadDec').addEventListener('click', downloadDecrypted);

function switchLanguage() {
  currentLang = document.getElementById('langToggle').checked ? 'ar' : 'en';
  localStorage.setItem('lang', currentLang);
  document.body.style.direction = currentLang === 'ar' ? 'rtl' : 'ltr';

  // ✅ أضف هذا السطر لتغيير مكان شريط التحكم
  const controlBar = document.querySelector('.control-bar');
  controlBar.style.right = currentLang === 'ar' ? '15px' : 'auto';
  controlBar.style.left = currentLang === 'en' ? '15px' : 'auto';

  // تغيير النصوص حسب اللغة
  document.querySelectorAll('[data-ar]').forEach(el => {
    el.textContent = el.getAttribute(`data-${currentLang}`);
  });

  document.getElementById('inputMessage').placeholder =
    currentLang === 'ar' ? "اكتب رسالتك هنا..." : "Type your message here...";
}

function toggleDarkMode() {
  isDark = document.getElementById('darkToggle').checked;
  localStorage.setItem('dark', isDark);
  document.body.classList.toggle('dark-mode', isDark);
}

async function encrypt() {
  const message = document.getElementById('inputMessage').value;
  const res = await fetch('/encrypt', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({message})
  });
  const data = await res.json();
  document.getElementById('encryptedMessage').value = data.encrypted_message;
  document.getElementById('encryptedKey').value = data.encrypted_key;
  document.getElementById('decryptedMessage').value = '';
}

async function decrypt() {
  const encrypted_message = document.getElementById('encryptedMessage').value;
  const encrypted_key = document.getElementById('encryptedKey').value;
  const res = await fetch('/decrypt', {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({ encrypted_message, encrypted_key })
  });
  const data = await res.json();
  document.getElementById('decryptedMessage').value = data.result;
}

function downloadEncrypted() {
  const message = document.getElementById('encryptedMessage').value;
  const key = document.getElementById('encryptedKey').value;

  if (!message || !key) {
    alert(currentLang === 'ar' ? "يرجى أولاً تشفير الرسالة قبل التحميل." : "Please encrypt the message first.");
    return;
  }

  const content = `🔒 ${currentLang === 'ar' ? "الرسالة المشفرة" : "Encrypted Message"}:\n${message}\n\n🔑 ${currentLang === 'ar' ? "المفتاح المشفر" : "Encrypted Key"}:\n${key}`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = currentLang === 'ar' ? 'البيانات_المشفرة.txt' : 'encrypted_data.txt';
  link.click();
}

function downloadDecrypted() {
  const original = document.getElementById('decryptedMessage').value;

  if (!original) {
    alert(currentLang === 'ar' ? "يرجى أولاً فك التشفير قبل التحميل." : "Please decrypt the message first.");
    return;
  }

  const content = `✅ ${currentLang === 'ar' ? "الرسالة الأصلية" : "Original Message"}:\n${original}`;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = currentLang === 'ar' ? 'الرسالة_الأصلية.txt' : 'original_message.txt';
  link.click();
}