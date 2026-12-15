# MediMind-AI: Verification Code Feature - Complete Testing Guide

## 🧪 Pre-Testing Setup

### 1. Start Backend Server
```bash
cd BackEnd
npm install  # If needed
npm start
```

### 2. Start Frontend Development Server
```bash
cd FrontEnd
npm install  # If needed
npm run dev
```

### 3. Open Browser
Navigate to `http://localhost:5173`

---

## 📋 Quick Test Scenarios

### Test 1: Successful Login and Verification ✅
1. Click "Sign In" on landing page
2. Enter credentials and click "Sign In"
3. Should redirect to Verification page (NOT dashboard)
4. Code should be visible in development mode
5. Enter code and click "Verify Code"
6. Should show success message and redirect to dashboard

### Test 2: Code Entry Validation ✅
- Input accepts only numbers (0-9)
- Input limited to 6 digits maximum
- Entered code displayed as dots for security
- "Verify Code" button enables when 6 digits entered

### Test 3: Invalid Code ❌
1. Enter wrong 6-digit code
2. Click "Verify Code"
3. Should show error: "Invalid verification code"
4. Attempts remaining decrements from 5 → 4 → 3
5. After 5 failed attempts, button disables

### Test 4: Code Expiration ⏱️
- Timer displays real-time countdown (5:00 to 0:00)
- After 5 minutes, code expires
- Trying to verify expired code shows error
- Must click "Resend Code" to get new code

### Test 5: Resend Code Button 🔄
1. Click "Resend Code" button
2. Shows loading state ("Sending...")
3. Success message appears
4. Timer resets to 5:00
5. Attempts reset to 5
6. New code displayed (dev mode)

### Test 6: Back to Login 🔙
1. Click "Back to Login" button
2. Navigate back to login page
3. All verification data cleared

### Test 7: Responsive Design 📱
Test at different screen sizes:
- Desktop (1024px+): Full layout
- Tablet (768px): Responsive layout
- Mobile (480px): Single column
- Small Mobile (375px): Optimized layout

### Test 8: Session Management 🔐
1. Complete verification → Dashboard
2. Refresh page → Should stay logged in
3. Check localStorage has: token and user data
4. User data shows: isVerified: true

---

## 🔍 Backend Validation

### Check Logs
```bash
# Backend console should show:
✓ Login endpoint called
✓ Verification code generated
✓ Code hashed and stored
✓ Verification attempted
✓ Code verified or failed
```

### Database Records
```javascript
// In MongoDB:
1. Users collection:
   - Find test user
   - Should have: isVerified: true
   - Should have: lastVerificationAt: timestamp

2. VerificationCodes collection:
   - Should have records with codeHash (not plain code)
   - Should have: expiresAt timestamp
   - Should have: isUsed: true (after verification)
```

---

## 📊 Browser DevTools Inspection

### Application Tab (F12)
```
Check LocalStorage:
✓ token: JWT permanent token
✓ user: JSON object with isVerified: true
```

### Network Tab (F12 → Network)
```
Requests should show:
✓ POST /api/auth/login (200)
✓ POST /api/auth/verify-code (200)
✓ POST /api/auth/resend-code (200)
✓ All have Authorization header
```

### Console Tab (F12 → Console)
```
✓ No red error messages
✓ No warnings
✓ No failed requests
```

---

## ✅ Pass/Fail Checklist

**PASS ✅ when:**
- [ ] Login redirects to verification page
- [ ] Code input accepts 6 digits only
- [ ] Valid code verifies successfully
- [ ] Invalid code shows error
- [ ] 5 failed attempts lock form
- [ ] Resend generates new code
- [ ] Timer counts down correctly
- [ ] Expired code shows error
- [ ] Back to login works
- [ ] Responsive on all sizes
- [ ] No console errors
- [ ] All API requests succeed
- [ ] localStorage updated correctly
- [ ] Can access dashboard after verification

**FAIL ❌ if:**
- [ ] Login bypasses verification
- [ ] Invalid code accepted
- [ ] No error messages shown
- [ ] Can bypass attempt limit
- [ ] Timer doesn't update
- [ ] Console shows errors
- [ ] API requests fail
- [ ] Can access dashboard without verification

---

## 🚀 Production Readiness

**Before production deployment:**

1. ✅ Set `NODE_ENV=production`
2. ✅ Remove code from API responses
3. ✅ Configure email/SMS service
4. ✅ Update verification endpoint to send via email
5. ✅ Remove development code display
6. ✅ Enable HTTPS
7. ✅ Set secure cookie flags
8. ✅ Configure rate limiting with Redis
9. ✅ Test with production database
10. ✅ Monitor logs for issues

---

## 📞 Troubleshooting

### "Page doesn't redirect to verification"
- Check browser console for errors
- Check backend logs
- Verify login endpoint returns `tempToken`
- Clear browser cache

### "Code doesn't verify"
- Check the code matches exactly
- Check timer hasn't expired
- Check only 5 attempts allowed
- Clear code and retry

### "Timer not showing"
- Check browser time is correct
- Refresh page
- Check expiresAt timestamp from API

### "Resend locked"
- Resend limited to 3 per hour
- Code valid for 5 minutes
- Wait 1 hour or test with new code

---

## 📈 Performance Metrics

Expected performance:
- Login response: <500ms
- Code generation: <100ms  
- Code verification: <300ms
- Page redirect: <2 seconds
- Timer updates: Real-time

---

**Testing Complete! Ready for deployment.** ✅
