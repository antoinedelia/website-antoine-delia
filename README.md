<div align="center">

# ☁️ antoinedelia.fr

**My personal website: a résumé with its head in the clouds.**

[![Deploy](https://github.com/antoinedelia/website-antoine-delia/actions/workflows/main.yml/badge.svg?branch=main)](https://github.com/antoinedelia/website-antoine-delia/actions/workflows/main.yml)
![Three.js](https://img.shields.io/badge/Three.js-141b4d?logo=threedotjs&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-no_framework-141b4d?logo=javascript&logoColor=white)
![Terraform](https://img.shields.io/badge/Terraform-141b4d?logo=terraform&logoColor=white)
![AWS](https://img.shields.io/badge/AWS-S3_+_CloudFront-141b4d)

<a href="https://antoinedelia.fr"><img src=".github/images/hero.webp" alt="Home page of antoinedelia.fr: name, title and portrait above a sea of clouds" width="100%"></a>

### [Visit the website →](https://antoinedelia.fr)

[🇫🇷 Français](https://antoinedelia.fr/) · [🇬🇧 English](https://antoinedelia.fr/en/)

</div>

## ✨ Highlights

| Skills | Hobbies | Contact |
| :---: | :---: | :---: |
| <img src=".github/images/skills.webp" alt="Skill tiles on a blue sky"> | <img src=".github/images/hobbies.webp" alt="Running, video games and Japanese on a red background"> | <img src=".github/images/night.webp" alt="Contact section under the moon and stars"> |

- 🌅 **A living sky.** Soft 3D clouds drift by, and morning turns to night as you scroll.
- 🗣️ **Two languages.** French by default, English in one click.
- 🖨️ **A résumé that is never out of date.** The download button prints the page itself, laid out as a one-page CV.
- 📱 **Made for every screen.** It works on phones and desktops, respects reduced motion, and has a plain sky for browsers without WebGL.
- 🪑 **A few secrets.** If you know what a bench is for, try resting on it.

## 🚀 Run it locally

There is nothing to install and no build step:

```sh
git clone https://github.com/antoinedelia/website-antoine-delia.git
cd website-antoine-delia
python3 -m http.server -d web
```

Then open <http://localhost:8000>.

## 🏗️ From commit to cloud

```mermaid
flowchart LR
    PR[Pull request] --> Preview[Preview on GitHub Pages]
    PR --> Plan[Terraform plan]
    PR -->|merge| Main[main]
    Main --> Apply[Terraform apply]
    Apply --> S3[(Private S3 bucket)]
    S3 --> CF[CloudFront]
    CF --> Site([antoinedelia.fr])
```

- **Opening a pull request** publishes a preview (see "View deployment" on the pull request) and shows the Terraform plan. The preview is removed when the pull request is closed.
- **Merging into `main`** deploys the infrastructure, then the website.

CloudFront is on the [flat-rate Free plan](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html), so a flood of requests adds no CloudFront or WAF charges. Requests that reach S3, such as for missing pages, are still billed by S3. A WAF web ACL in front of the site blocks any address that sends more than 300 requests in 5 minutes.

## 🗂️ Project structure

```text
web/                  The website, served as is
├── index.html        Content, in French
├── en/index.html     English page, generated: do not edit
├── css/site.css      Styles, including the printed résumé
└── js/
    ├── main.js       Menu and small interactions
    ├── scene.js      The 3D sky
    └── vendor/       Three.js, reduced to what the sky needs
i18n/                 English texts, and the script that builds the English page
terraform/            AWS infrastructure
.github/workflows/    Previews and deployment
```

## 🔧 Maintenance notes

<details>
<summary><b>Edit the content or the translation</b></summary>
<br>

`index.html` holds the French text. Each translated element has a `data-i18n` attribute whose key points to the English text in `i18n/en.mjs`, so update both. Then regenerate `en/index.html` and commit it (the CI checks it):

```sh
node i18n/build.mjs
```

The `<head>` of `index.html` also describes me to search engines (JSON-LD): keep it in line with the content.

</details>

<details>
<summary><b>Keep the résumé on one page</b></summary>
<br>

The `@media print` rules at the end of `css/site.css` turn the page into an A4 résumé. It is nearly full: after a content change, check the print preview in both languages.

</details>

<details>
<summary><b>Change the sky</b></summary>
<br>

Sections with a `data-phase` attribute set the time of day. The colours of each phase are in `PHASES`, at the top of `js/scene.js`.

</details>

<details>
<summary><b>Update Three.js</b></summary>
<br>

`js/vendor/three.min.js` is Three.js 0.188.0 with only the classes that `scene.js` uses. To update it or use another class, list the exports in an `entry.js` (`export { Scene, Mesh, ... } from 'three';`), then run:

```sh
esbuild entry.js --bundle --minify --format=esm --legal-comments=inline --outfile=web/js/vendor/three.min.js
```

</details>

<details>
<summary><b>Add a Japanese character</b></summary>
<br>

`fonts/zen-kaku-gothic-new-ja-subset.woff2` only contains the characters used on the page. A new one needs a new subset, which Google Fonts can generate:
`https://fonts.googleapis.com/css2?family=Zen+Kaku+Gothic+New:wght@700&text=...`

</details>
