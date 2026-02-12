# ⚡ QR Code - Quick Installation

## One Command to Add QR Codes

Run this in your `client` folder:

```bash
npm install qrcode.react
```

That's it! ✅

---

## Verification

After installation, check:

1. **Open `client/package.json`**
   - Look for `"qrcode.react": "^1.x.x"` in dependencies

2. **Run the app**
   ```bash
   npm start
   ```

3. **Go to checkout**
   - Select "UPI Payment"
   - Should see QR code
   - Try to scan it!

---

## What You Get

After installation:

✅ QR codes auto-generate for payments
✅ Customers can scan to pay instantly
✅ Download button to save QR code
✅ Manual UPI entry as fallback
✅ Beautiful orange-themed QR codes

---

## Troubleshooting Installation

### Issue: Installation fails

**Solution:**
```bash
npm cache clean --force
npm install qrcode.react
```

### Issue: "Module not found" error

**Solution:**
```bash
npm install
npm start
```

### Issue: QR code not showing

**Solution:**
1. Restart frontend: `npm start`
2. Clear browser cache
3. Check console for errors (F12)

---

## Test It

1. Go to checkout page
2. Add product to cart
3. Click "UPI Payment"
4. Should see QR code
5. Try scanning with phone's camera app or UPI app
6. Click "Download QR Code" to save

---

## Next

✅ Installation complete!

Now test on your checkout page.

See `QR_CODE_IMPLEMENTATION_GUIDE.md` for full details.
