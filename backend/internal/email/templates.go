package email

import "fmt"

func baseLayout(preheader, body string) string {
	return fmt.Sprintf(`<!DOCTYPE html>
<html lang="en" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1.0">
<meta http-equiv="X-UA-Compatible" content="IE=edge">
<meta name="x-apple-disable-message-reformatting">
<meta name="color-scheme" content="light">
<meta name="supported-color-schemes" content="light">
<title>Zevform</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style>
*{margin:0;padding:0}
table{border-spacing:0;border-collapse:collapse}
td{padding:0}
img{border:0;display:block}
a{color:#18181b;text-decoration:none}
@media only screen and (max-width:620px){
.container{width:100%% !important;padding:16px !important}
.content{padding:24px 20px !important}
.btn a{padding:14px 24px !important;font-size:15px !important}
}
</style>
</head>
<body style="margin:0;padding:0;word-spacing:normal;background-color:#f4f4f5;-webkit-text-size-adjust:100%%;-ms-text-size-adjust:100%%">
<div style="display:none;font-size:1px;color:#f4f4f5;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden">%s&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color:#f4f4f5">
<tr><td align="center" style="padding:48px 16px">

<!-- Logo -->
<table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0">
<tr><td align="center" style="padding-bottom:32px">
<img src="https://www.zevform.com/favicon.png" alt="Zevform" width="40" height="40" style="display:block;border:0;border-radius:10px" />
</td></tr>
</table>

<!-- Card -->
<table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;border:1px solid #e4e4e7;overflow:hidden">
<tr><td class="content" style="padding:40px 48px">%s</td></tr>
</table>

<!-- Footer -->
<table role="presentation" class="container" width="560" cellpadding="0" cellspacing="0">
<tr><td style="padding:32px 48px 0;text-align:center">
<p style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#a1a1aa">&copy; 2026 Zevform, Inc. All rights reserved.</p>
<p style="margin:0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:12px;line-height:1.5;color:#a1a1aa">
<a href="https://www.zevform.com" style="color:#71717a;text-decoration:underline">Website</a>
&nbsp;&middot;&nbsp;
<a href="https://www.zevform.com/privacy" style="color:#71717a;text-decoration:underline">Privacy</a>
&nbsp;&middot;&nbsp;
<a href="https://www.zevform.com/terms" style="color:#71717a;text-decoration:underline">Terms</a>
</p>
</td></tr>
</table>

</td></tr>
</table>
</body></html>`, preheader, body)
}

func button(text, href string) string {
	return fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" class="btn">
<tr><td align="center" style="padding:28px 0 4px">
<!--[if mso]><v:roundrect xmlns:v="urn:schemas-microsoft-com:vml" href="%s" style="height:48px;v-text-anchor:middle;width:220px" arcsize="17%%" fillcolor="#18181b"><center style="color:#ffffff;font-family:sans-serif;font-size:15px;font-weight:bold">%s</center></v:roundrect><![endif]-->
<!--[if !mso]><!-->
<a href="%s" style="display:inline-block;background-color:#18181b;color:#ffffff;padding:14px 36px;border-radius:10px;text-decoration:none;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-weight:600;font-size:15px;line-height:1.2;text-align:center;transition:background-color 0.2s">%s</a>
<!--<![endif]-->
</td></tr>
</table>`, href, text, href, text)
}

func divider() string {
	return `<table role="presentation" width="100%%" cellpadding="0" cellspacing="0"><tr><td style="padding:24px 0"><div style="height:1px;background-color:#e4e4e7;line-height:1px">&nbsp;</div></td></tr></table>`
}

func heading(text string) string {
	return fmt.Sprintf(`<h1 style="margin:0 0 8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:24px;font-weight:700;color:#18181b;letter-spacing:-0.3px;line-height:1.3">%s</h1>`, text)
}

func paragraph(text string) string {
	return fmt.Sprintf(`<p style="margin:0 0 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#3f3f46">%s</p>`, text)
}

func smallText(text string) string {
	return fmt.Sprintf(`<p style="margin:16px 0 0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;line-height:1.5;color:#a1a1aa">%s</p>`, text)
}

// ConfirmEmail sends an email verification link after signup
func ConfirmEmail(confirmURL string) string {
	return baseLayout("Please confirm your email to get started with Zevform",
		heading("Confirm your email address")+
			paragraph("Thanks for signing up for Zevform. To start creating forms, please verify your email by clicking the button below.")+
			button("Confirm Email Address", confirmURL)+
			smallText("If you didn't create a Zevform account, you can safely ignore this email."))
}

// ResetPassword sends a password reset link
func ResetPassword(resetURL string) string {
	return baseLayout("Reset your Zevform password",
		heading("Reset your password")+
			paragraph("We received a request to reset the password for your Zevform account. Click the button below to choose a new password.")+
			button("Reset Password", resetURL)+
			smallText("This link expires in 1 hour. If you didn't request a password reset, no action is needed &mdash; your account is secure."))
}

// WelcomeEmail sends a welcome message to new users
func WelcomeEmail(name, loginURL string) string {
	title := "Welcome to Zevform"
	if name != "" {
		title = fmt.Sprintf("Welcome to Zevform, %s", name)
	}
	return baseLayout("Your Zevform account is ready",
		heading(title)+
			paragraph("Your account is set up and ready to go. Zevform makes it easy to create beautiful, interactive forms that people love to fill out.")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px">
<tr><td style="padding:12px 0 6px">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:top;font-size:18px;line-height:1">&#10003;</td>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#3f3f46"><strong style="color:#18181b">Create forms</strong> with our drag-and-drop builder</td>
</tr></table>
</td></tr>
<tr><td style="padding:6px 0">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:top;font-size:18px;line-height:1">&#10003;</td>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#3f3f46"><strong style="color:#18181b">Collect responses</strong> and analyze them in real time</td>
</tr></table>
</td></tr>
<tr><td style="padding:6px 0">
<table role="presentation" cellpadding="0" cellspacing="0"><tr>
<td style="padding-right:12px;vertical-align:top;font-size:18px;line-height:1">&#10003;</td>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#3f3f46"><strong style="color:#18181b">Integrate</strong> with Slack, Notion, Google Sheets &amp; more</td>
</tr></table>
</td></tr>
</table>`)+
			button("Go to Dashboard", loginURL))
}

// TeamInvite sends a workspace invitation
func TeamInvite(workspaceName, inviterName, inviteURL string) string {
	return baseLayout(fmt.Sprintf("%s invited you to join %s on Zevform", inviterName, workspaceName),
		heading("You've been invited")+
			paragraph(fmt.Sprintf("<strong>%s</strong> has invited you to collaborate on <strong>%s</strong> in Zevform.", inviterName, workspaceName))+
			button("Accept Invitation", inviteURL)+
			smallText("This invitation expires in 7 days. If you don't recognize this sender, you can ignore this email."))
}

// FormSubmission notifies form owner of a new response
func FormSubmission(formTitle, viewURL string, responseCount int) string {
	return baseLayout(fmt.Sprintf("New response on %s", formTitle),
		heading("New form response")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f4f4f5;border-radius:12px">
<tr><td style="padding:20px 24px">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Form</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
<tr><td colspan="2" style="padding:8px 0"><div style="height:1px;background-color:#e4e4e7">&nbsp;</div></td></tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Total responses</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%d</td>
</tr>
</table>
</td></tr>
</table>`, formTitle, responseCount)+
			button("View Response", viewURL))
}

// --- Billing Templates ---

// SubscriptionActivated notifies when a subscription becomes active
func SubscriptionActivated(planName string, dashboardURL string) string {
	return baseLayout("Your Zevform Pro subscription is active",
		heading("Subscription activated")+
			paragraph(fmt.Sprintf("Your <strong>%s</strong> plan is now active. You've unlocked all premium features.", planName))+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f0fdf4;border-radius:12px;border:1px solid #bbf7d0">
<tr><td style="padding:16px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#166534">
&#9989;&ensp;Unlimited forms &ensp;&middot;&ensp; AI generation &ensp;&middot;&ensp; Custom domains &ensp;&middot;&ensp; Priority support
</td></tr>
</table>`)+
			button("Go to Dashboard", dashboardURL))
}

// SubscriptionRenewed notifies of a successful renewal
func SubscriptionRenewed(planName string, nextBillingDate string, dashboardURL string) string {
	return baseLayout("Your Zevform subscription has been renewed",
		heading("Subscription renewed")+
			paragraph(fmt.Sprintf("Your <strong>%s</strong> plan has been successfully renewed.", planName))+
			receiptRow("Next billing date", nextBillingDate)+
			button("Go to Dashboard", dashboardURL))
}

// SubscriptionCancelled confirms cancellation
func SubscriptionCancelled(planName string, expiresAt string) string {
	return baseLayout("Your Zevform subscription has been cancelled",
		heading("Subscription cancelled")+
			paragraph(fmt.Sprintf("Your <strong>%s</strong> plan has been cancelled. You'll continue to have access to all premium features until your current billing period ends.", planName))+
			receiptRow("Access until", expiresAt)+
			smallText("Changed your mind? You can resubscribe at any time from your billing settings."))
}

// SubscriptionExpired notifies when access has ended
func SubscriptionExpired(planName string, resubscribeURL string) string {
	return baseLayout("Your Zevform subscription has expired",
		heading("Subscription expired")+
			paragraph(fmt.Sprintf("Your <strong>%s</strong> plan has expired and your account has been moved to the Free plan.", planName))+
			paragraph("Resubscribe to regain access to unlimited forms, AI credits, custom domains, and more.")+
			button("Resubscribe", resubscribeURL))
}

// PaymentReceipt sends a payment confirmation
func PaymentReceipt(amount string, planName string, date string) string {
	return baseLayout("Payment receipt from Zevform",
		heading("Payment received")+
			paragraph("Here's your receipt for your recent payment.")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f4f4f5;border-radius:12px">
<tr><td style="padding:20px 24px">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Plan</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
<tr><td colspan="2" style="padding:6px 0"><div style="height:1px;background-color:#e4e4e7">&nbsp;</div></td></tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Amount</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
<tr><td colspan="2" style="padding:6px 0"><div style="height:1px;background-color:#e4e4e7">&nbsp;</div></td></tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Date</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
</table>
</td></tr>
</table>`, planName, amount, date))
}

// PaymentFailed alerts user of a failed payment
func PaymentFailed(amount string, retryURL string) string {
	return baseLayout("Action required: payment failed",
		heading("Payment failed")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#fef2f2;border-radius:12px;border:1px solid #fecaca">
<tr><td style="padding:16px 24px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:14px;line-height:1.6;color:#991b1b">
&#9888;&ensp;We were unable to process your payment of <strong>%s</strong>.
</td></tr>
</table>`, amount)+
			paragraph("Please update your payment method to avoid any interruption to your service.")+
			button("Update Payment Method", retryURL))
}

// CreditsPurchased confirms credits have been added
func CreditsPurchased(credits int, amount string) string {
	return baseLayout("AI credits added to your Zevform account",
		heading("Credits purchased")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f4f4f5;border-radius:12px">
<tr><td style="padding:20px 24px">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Credits added</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:22px;color:#18181b;font-weight:700;line-height:1.3">%d</td>
</tr>
<tr><td colspan="2" style="padding:6px 0"><div style="height:1px;background-color:#e4e4e7">&nbsp;</div></td></tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Amount paid</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
</table>
</td></tr>
</table>`, credits, amount)+
			paragraph("Your credits are available immediately. Use them to generate forms with AI."))
}

// RefundProcessed confirms a refund
func RefundProcessed(amount string) string {
	return baseLayout("Refund processed for your Zevform payment",
		heading("Refund processed")+
			paragraph(fmt.Sprintf("A refund of <strong>%s</strong> has been issued to your original payment method.", amount))+
			smallText("Please allow 5&ndash;10 business days for the refund to appear on your statement."))
}

// ContactFormNotification sends contact form data to the support team
func ContactFormNotification(name, emailAddr, subject, message string) string {
	return baseLayout("New contact form submission",
		heading("New contact submission")+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f4f4f5;border-radius:12px">
<tr><td style="padding:20px 24px">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px;padding-bottom:4px">From</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5;padding-bottom:4px">%s</td>
</tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px;padding-bottom:4px">Email</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;line-height:1.5;padding-bottom:4px">%s</td>
</tr>
<tr><td colspan="2" style="padding:6px 0"><div style="height:1px;background-color:#e4e4e7">&nbsp;</div></td></tr>
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">Subject</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
</table>
</td></tr>
</table>`, name, emailAddr, subject)+
			fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr><td style="padding:16px 20px;background-color:#fafafa;border-radius:10px;border:1px solid #e4e4e7;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;line-height:1.7;color:#3f3f46">%s</td></tr>
</table>`, message))
}

// receiptRow renders a single label-value row in a receipt-style box
func receiptRow(label, value string) string {
	return fmt.Sprintf(`<table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="margin:4px 0 20px;background-color:#f4f4f5;border-radius:12px">
<tr><td style="padding:16px 24px">
<table role="presentation" width="100%%" cellpadding="0" cellspacing="0">
<tr>
<td style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;color:#71717a;line-height:1.5;text-transform:uppercase;letter-spacing:0.5px">%s</td>
<td style="text-align:right;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:15px;color:#18181b;font-weight:600;line-height:1.5">%s</td>
</tr>
</table>
</td></tr>
</table>`, label, value)
}
