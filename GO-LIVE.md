# URBAN CLAPPER ko online daalne ki list

"Aap" wale kaam aapke naam, documents ya paise se honge. "Main" wale kaam main kar dunga.
Password, OTP, card details aur secret keys chat me mat bhejiye.
Technical detail [DEPLOY.md](DEPLOY.md) me hai. Rates December 2026 me web se dekhe gaye the, kharidne se pehle official page par dobara dekh lijiye.

## Step 1: Jin kaamon me din lagte hain (aaj hi shuru karein)

- [ ] **Aap:** SMS provider (jaise MSG91) par account banaiye.
- [ ] **Aap:** Us provider ki madad se DLT registration kariye: entity, 6 akshar ka sender ID aur OTP ka message template. Bina DLT ke OTP SMS block ho jaata hai. Fee lagbhag ₹5,900 batayi gayi hai.
  - Provider se poochiye: "Mere paas GST nahi hai to DLT registration ho jayega?" (agar GST nahi hai)
- [ ] **Aap:** ₹99 lene ke liye business UPI ID banaiye (Google Pay for Business, PhonePe Business ya Paytm for Business). Iska koi charge nahi lagta. Personal UPI ID par app se bheje payment ruk sakte hain.
- [ ] **Aap:** Apne phone se ek booking karke ₹99 bhej kar dekhiye ki booking code note me aata hai. Phir wahi ₹99 wapas bhej kar dekhiye.
- UPI payment apne aap confirm nahi hota. Aap bank app me dekh kar admin me reference number (UTR) daalte hain.
- [ ] **Aap:** Shoppers ki madad ke liye ek WhatsApp number tay kariye.
- [ ] **Aap:** Domain lena hai to abhi tay kariye. Install hone ke baad address badalna mushkil hota hai.
- [ ] **Aap:** Privacy page, refund rules aur GST ek baar CA aur vakil ko dikhaiye.

## Step 2: Database (Supabase)

- [x] **Aap:** [supabase.com](https://supabase.com) par account banaiye aur Mumbai region me project banaiye. Database password apne paas sambhal kar rakhiye.
- [ ] **Aap:** Terminal me `npx supabase login` chalaiye.
- [x] **Main:** Project ko link karke tables, rules aur photo bucket bana dunga (`supabase link`, `supabase db push`).
- [ ] **Aap:** Dashboard me Authentication ke andar phone sign-in on kariye. Email sign-in admin ke liye on rehne dijiye. CAPTCHA on mat kariye.

## Step 3: SMS template (MSG91)

Code ban chuka hai (`/api/sms-hook`). MSG91 ke asli account ke saath abhi test nahi hua.

- [ ] **Aap:** DLT par OTP ka message manzoor karwaiye, jaise: `Your URBAN CLAPPER sign-in code is {#var#}. Do not share it.`
- [ ] **Aap:** MSG91 me usi message ka template banaiye aur code wali jagah `##otp##` likhiye. Template ID aur Auth Key sambhal kar rakhiye.
- Variable ka naam `otp` na ho to Vercel me `MSG91_OTP_VAR` me wahi naam likhiye.

## Step 4: Website (Vercel)

- [ ] **Aap:** [vercel.com](https://vercel.com) par account banaiye. Dukaan ka commercial kaam hai, isliye Pro plan chahiye.
- [ ] **Aap:** Terminal me `npx vercel login` chalaiye.
- [ ] **Aap:** Vercel dashboard me ye settings bhariye:

| Setting | Kahan se milegi |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase, API settings |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase, API settings |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase, API settings (secret) |
| `ADMIN_EMAIL` | Aapka admin email |
| `UPI_ID` | Aapki business UPI ID, jaise `name@bank` |
| `PAYMENT_LINK_URL` | Zaroori nahi agar `UPI_ID` hai. Payment link, `https://` se shuru |
| `SUPPORT_WHATSAPP` | 10 ank ka madad wala number |
| `ANTHROPIC_API_KEY` | Zaroori nahi. Photo se details apne aap bharne ke liye |
| `MSG91_AUTH_KEY` | MSG91 dashboard (secret) |
| `MSG91_TEMPLATE_ID` | MSG91 template |
| `SEND_SMS_HOOK_SECRET` | Step 4B se |

- [ ] **Main:** Aapke haan kehne par deploy karunga, aur domain ho to jodne me madad karunga.

## Step 4B: SMS hook chalu karna (website online hone ke baad)

- [ ] **Aap:** Supabase dashboard me Authentication, Hooks, "Send SMS hook" add kariye. Type HTTPS, URL `https://<aapka-address>/api/sms-hook`.
- [ ] **Aap:** "Generate secret" dabaiye. Wo `v1,whsec_...` wali value Vercel me `SEND_SMS_HOOK_SECRET` me daaliye aur hook save kariye.
- [ ] **Main:** Dobara deploy karunga, taaki nayi settings lag jayein.

## Dukaandaar khud kaise judega

- Dukaandaar ko link bhejiye: `https://<aapka-address>/seller` (app ke Help page par bhi "List your shop" hai).
- Wo apni dukaan ke WhatsApp number se OTP login karta hai, dukaan register karta hai, aur photo daalta hai.
- Aap admin me Shops kholkar **Approve** dabate hain. Uske baad hi customer ko dukaan dikhti hai.
- Jo dukaan aapne admin se jodi hai, usme wahi number daaliye jo dukaandaar ka hai. Us number se login karne wala hi dukaan sambhal sakta hai.

## Plans aur kamai

- Admin, Shops, **Plans** me Free aur Pro ka daam, pieces ki limit aur commission tay kariye. Abhi ke number sirf shuruaati hain.
- Dukaandaar Pro ke paise UPI se bhejta hai. Aap us dukaan ke page par payment reference daalkar **Switch on Pro** dabate hain. Online payment phase 3 me aayega (`docs/SAAS.md`).

## Step 5: Admin aur asli data

- [ ] **Aap:** `.env.production.local` file me upar wali settings daaliye (git me nahi jaati), phir ye chalaiye aur lamba, naya password rakhiye:

```powershell
$env:ENV_FILE='.env.production.local'; npm run create-admin; Remove-Item Env:ENV_FILE
```

- [ ] **Aap:** Asli dukaan me khade hokar dukaan add kariye ("Use my current location"), phir asli photos ke saath pieces.
- Live database par `npm test` ya `npm run seed-sample` kabhi mat chalaiye.

## Step 6: Asli phone par jaanch

- [ ] Apne number par OTP SMS aaye.
- [ ] Ek piece book karein, ₹99 pay karein, admin me record aur confirm karein, phir refund karein.
- [ ] Android par Chrome ka "Install", iPhone par Safari, Share, "Add to Home Screen".
- [ ] Internet band karke app kholein: "No internet" screen dikhe.

## Step 7: Play Store (baad me, zaroori nahi)

- [ ] **Aap:** Google Play developer account ($25, ek baar).
- [ ] **Main:** [PWABuilder](https://www.pwabuilder.com) se Android package banwane me madad karunga.

## Kharcha

| Cheez | Lagbhag |
|---|---|
| Supabase Pro | $25 mahina. Free plan bhi hai, par ek hafta istemal na ho to project ruk jaata hai |
| Vercel Pro | $20 mahina |
| DLT registration | Lagbhag ₹5,900 |
| SMS | Har OTP ka alag charge, provider se poochiye |
| Domain | Saalana, naam par depend karta hai |
| Play Store | $25, ek baar |
