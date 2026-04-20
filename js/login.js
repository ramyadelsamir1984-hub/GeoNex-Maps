document.addEventListener('DOMContentLoaded', () => {
    // عناصر تسجيل الدخول
    const loginContainer = document.getElementById('loginContainer');
    const registerContainer = document.getElementById('registerContainer');
    const forgotContainer = document.getElementById('forgotContainer');
    const resetContainer = document.getElementById('resetContainer');
    
    const showRegisterBtn = document.getElementById('showRegisterBtn');
    const showLoginBtn = document.getElementById('showLoginBtn');
    const forgotPasswordBtn = document.getElementById('forgotPasswordBtn');
    const backToLoginBtn = document.getElementById('backToLoginBtn');
    const backToLoginFromResetBtn = document.getElementById('backToLoginFromResetBtn');
    
    const loginForm = document.getElementById('loginForm');
    const registerForm = document.getElementById('registerForm');
    const forgotForm = document.getElementById('forgotForm');
    const resetForm = document.getElementById('resetForm');

    let resetEmail = '';

    // ========== التنقل بين النماذج ==========
    
    if (showRegisterBtn) {
        showRegisterBtn.addEventListener('click', (e) => {
            e.preventDefault();
            loginContainer.style.display = 'none';
            registerContainer.style.display = 'block';
            forgotContainer.style.display = 'none';
            resetContainer.style.display = 'none';
        });
    }

    if (showLoginBtn) {
        showLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            registerContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            forgotContainer.style.display = 'none';
            resetContainer.style.display = 'none';
        });
    }

    if (forgotPasswordBtn) {
        forgotPasswordBtn.addEventListener('click', (e) => {
            e.preventDefault();
            loginContainer.style.display = 'none';
            registerContainer.style.display = 'none';
            forgotContainer.style.display = 'block';
            resetContainer.style.display = 'none';
        });
    }

    if (backToLoginBtn) {
        backToLoginBtn.addEventListener('click', (e) => {
            e.preventDefault();
            forgotContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            registerContainer.style.display = 'none';
            resetContainer.style.display = 'none';
        });
    }

    if (backToLoginFromResetBtn) {
        backToLoginFromResetBtn.addEventListener('click', (e) => {
            e.preventDefault();
            resetContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            registerContainer.style.display = 'none';
            forgotContainer.style.display = 'none';
        });
    }

    // ========== إظهار/إخفاء كلمة المرور ==========
    document.querySelectorAll('.toggle-password').forEach(btn => {
        btn.addEventListener('click', () => {
            const targetId = btn.getAttribute('data-target');
            const input = document.getElementById(targetId);
            if (input) {
                const type = input.getAttribute('type') === 'password' ? 'text' : 'password';
                input.setAttribute('type', type);
                btn.querySelector('i').classList.toggle('fa-eye');
                btn.querySelector('i').classList.toggle('fa-eye-slash');
            }
        });
    });

    // ========== تحميل اسم المستخدم المحفوظ ==========
    const rememberCheckbox = document.getElementById('rememberMe');
    if (rememberCheckbox && localStorage.getItem('rememberedUsername')) {
        document.getElementById('loginUsername').value = localStorage.getItem('rememberedUsername');
        rememberCheckbox.checked = true;
    }

    // ========== تسجيل الدخول ==========
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const username = document.getElementById('loginUsername').value;
            const password = document.getElementById('loginPassword').value;

            const users = JSON.parse(localStorage.getItem('geonex_users')) || [];
            const user = users.find(u => u.username === username && u.password === password);

            if (user) {
                if (rememberCheckbox && rememberCheckbox.checked) {
                    localStorage.setItem('rememberedUsername', username);
                } else {
                    localStorage.removeItem('rememberedUsername');
                }

                if (typeof Auth !== 'undefined' && Auth.login) {
                    Auth.login(user.email, password);
                }
                window.location.href = 'map.html';
            } else {
                alert('اسم المستخدم أو كلمة المرور غير صحيحة');
            }
        });
    }

    // ========== إنشاء حساب جديد ==========
    if (registerForm) {
        registerForm.addEventListener('submit', (e) => {
            e.preventDefault();

            const username = document.getElementById('regUsername').value;
            const name = document.getElementById('regName').value;
            const email = document.getElementById('regEmail').value;
            const password = document.getElementById('regPassword').value;
            const confirmPassword = document.getElementById('regConfirmPassword').value;

            if (!username || !name || !email || !password) {
                alert('الرجاء ملء جميع الحقول');
                return;
            }

            if (password !== confirmPassword) {
                alert('كلمة المرور وتأكيدها غير متطابقين');
                return;
            }

            if (password.length < 6) {
                alert('كلمة المرور يجب أن تكون 6 أحرف على الأقل');
                return;
            }

            if (username.length < 3) {
                alert('اسم المستخدم يجب أن يكون 3 أحرف على الأقل');
                return;
            }

            let users = JSON.parse(localStorage.getItem('geonex_users')) || [];

            if (users.find(u => u.username === username)) {
                alert('اسم المستخدم هذا مسجل بالفعل');
                return;
            }

            if (users.find(u => u.email === email)) {
                alert('هذا البريد الإلكتروني مسجل بالفعل');
                return;
            }

            const newUser = {
                username: username,
                name: name,
                email: email,
                password: password,
                createdAt: new Date().toISOString()
            };

            users.push(newUser);
            localStorage.setItem('geonex_users', JSON.stringify(users));

            alert('تم إنشاء الحساب بنجاح! الرجاء تسجيل الدخول');

            registerContainer.style.display = 'none';
            loginContainer.style.display = 'block';
            registerForm.reset();
            document.getElementById('loginUsername').value = username;
        });
    }

    // ========== استعادة كلمة المرور ==========
    if (forgotForm) {
        forgotForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const email = document.getElementById('forgotEmail').value;

            if (Auth.emailExists(email)) {
                resetEmail = email;
                forgotContainer.style.display = 'none';
                resetContainer.style.display = 'block';
                document.getElementById('resetUserEmail').innerHTML = `للبريد: ${email}`;
                document.getElementById('forgotForm').reset();
            } else {
                alert('البريد الإلكتروني غير موجود في نظامنا');
            }
        });
    }

    // ========== إعادة تعيين كلمة المرور ==========
    if (resetForm) {
        resetForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const newPassword = document.getElementById('newPassword').value;
            const confirmNewPassword = document.getElementById('confirmNewPassword').value;

            if (newPassword.length < 6) {
                alert('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل');
                return;
            }

            if (newPassword !== confirmNewPassword) {
                alert('كلمة المرور الجديدة وتأكيدها غير متطابقين');
                return;
            }

            if (Auth.resetPassword(resetEmail, newPassword)) {
                alert('تم تغيير كلمة المرور بنجاح! يمكنك الآن تسجيل الدخول بكلمة المرور الجديدة');
                resetContainer.style.display = 'none';
                loginContainer.style.display = 'block';
                resetForm.reset();
                resetEmail = '';
            } else {
                alert('حدث خطأ، يرجى المحاولة مرة أخرى');
            }
        });
    }
});