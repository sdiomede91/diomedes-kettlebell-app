# Launching Diomedes: checklist

The app side is built: the paywall, the 1-week free trial and the lock. What's left is accounts and store setup, which only you can do. Do the steps in order; each one says when to send me something.

## 1. Developer accounts (start today; approval takes a few days)

- [ ] **Apple Developer Program**: developer.apple.com/programs → Enroll → Individual. $99 a year, usually approved in 1–2 days.
- [ ] **Google Play Console**: play.google.com/console → Personal account. $25 one time, plus an identity check that takes a few days.
  - New personal accounts must run a **closed test with 12 testers for 14 days** before the app can go public. Line up 12 friends with Android phones now.

## 2. Turn on the privacy and terms pages (2 minutes)

- [ ] On GitHub, open the diomedes-kettlebell-app repo, then **Settings → Pages**.
- [ ] Under Source, choose **Deploy from a branch**, then **main** and **/docs**, then Save.
- [ ] A few minutes later these should open:
  - https://sdiomede91.github.io/diomedes-kettlebell-app/privacy
  - https://sdiomede91.github.io/diomedes-kettlebell-app/terms

## 3. Apple (once approved)

- [ ] **App Store Connect → Business:**
  - accept the **Paid Apps agreement**
  - add your **bank account** and **tax forms**
  - Subscriptions can't go on sale until these are done.
- [ ] **Apps → + → New App**:
  - Name: Diomedes (if that name is taken, try "Diomedes: Kettlebell")
  - Bundle ID: `com.diomedes.app`
  - SKU: `diomedes`
- [ ] **Subscriptions:** create a group called `Diomedes`, then add two subscriptions:

  | Reference name | Product ID | Duration | Price |
  |---|---|---|---|
  | Diomedes Monthly | `diomedes_monthly` | 1 month | $4.99 |
  | Diomedes Yearly | `diomedes_yearly` | 1 year | $39.99 |

  - For **each** one, add an **Introductory Offer**: Free, 1 week, all countries.
  - Give each a display name and a one-line description. Example: "Daily kettlebell training. First week free."
- [ ] **Users and Access → Integrations → App Store Connect API**:
  - create a key with **App Manager** access
  - download the `.p8` file, and note the **Key ID** and **Issuer ID**
  - Then tell me. I'll open a secure form for it; don't paste it in chat.

## 4. Google Play (once approved)

- [ ] **Create app:** Diomedes, free app with in-app purchases.
- [ ] **Monetize → Subscriptions:**
  - add `diomedes_monthly` with a monthly base plan at $4.99
  - add `diomedes_yearly` with a yearly base plan at $39.99
  - on each, add an **offer**: free trial, 1 week, for new customers
- [ ] **Payments profile:** set up a merchant account so you can be paid.
- [ ] **Service account for uploads:** I'll walk you through this when we get here.

## 5. RevenueCat (free; connects both stores)

- [ ] Sign up at revenuecat.com and create a project called **Diomedes**.
- [ ] **Add both apps:** an App Store app and a Play Store app, connected with the keys the RevenueCat dashboard asks for.
- [ ] **Entitlement:** create one with identifier `member`, and attach both products to it.
- [ ] **Offering:** create one called `default`, marked as current, with:
  - an **Annual** package using `diomedes_yearly`
  - a **Monthly** package using `diomedes_monthly`
- [ ] **Send me the keys:** copy the two **public SDK keys** (`appl_…` and `goog_…`) and send them. These two are public by design, so chat is fine.

## 6. What I do next

1. Put the RevenueCat keys in the app.
2. Build with `eas build --profile preview` and send it to **TestFlight** and the **Play internal test**.
3. You test with a sandbox account:
   - the free week starts
   - workouts open
   - you cancel
   - the app locks
   - Restore works
4. **Move your data:** in Expo Go, go to Settings → Export, then Import in the TestFlight app.
5. **Store listing:** I write the description and keywords, and make screenshots.
6. **Submit for review:** Apple takes 1–3 days. Google goes live after the 14-day closed test.
