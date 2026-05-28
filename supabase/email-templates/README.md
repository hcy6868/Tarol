# Supabase Auth 邮件验证码模板

当前前端使用 Supabase Auth 的邮箱 OTP：

- 注册：`supabase.auth.signUp(...)` 后，用户输入邮件里的 `{{ .Token }}`。
- 登录/新设备验证：`supabase.auth.signInWithOtp(...)` 后，用户输入邮件里的 `{{ .Token }}`。
- 验证码长度：`mailer_otp_length = 6`。

需要在 Supabase Dashboard 里同步更新邮件模板，否则默认模板只会出现确认登录按钮，不会显示验证码。

操作位置：

1. 打开 Supabase Dashboard。
2. 进入 Authentication -> Emails -> Templates。
3. 将 `confirm-signup.html` 粘贴到 Confirm signup 模板。
4. 将 `magic-link.html` 粘贴到 Magic Link 模板。

关键点：模板正文必须包含 `{{ .Token }}`。`{{ .ConfirmationURL }}` 是确认链接，不是验证码。
