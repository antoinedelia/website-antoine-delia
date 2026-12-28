# CloudFront flat-rate Free plan

## Intent

A flood of requests must not produce a large AWS bill.

- **Goal:** move `antoinedelia.fr` to the CloudFront flat-rate Free plan ($0, no overage charges), managed in Terraform.
- **Non-goals:** the other distributions in the account, bot or scraper filtering, access logs.
- **Anti-goals:** blocking real visitors, or changing what the site serves.

## Approaches

| Approach | Trade-off |
|---|---|
| **A. Flat-rate Free plan (chosen)** | No overage charges. Sustained use above the allowance can slow delivery. |
| B. Pay-as-you-go with an AWS Budgets alert | Simple, but the bill stays uncapped. |
| C. Pay-as-you-go with a WAF rate limit | Blocks noisy IPs, but the bill stays uncapped. |

Anubis was rejected: it needs a server in front of the site, and CloudFront would still bill for the flood.

## Constraints

- Free allowance: 1M requests and 100 GB a month. Recent use is at most about 170k requests and 2.2 GB per 30 days.
- Plans reject `forwarded_values` and legacy cache settings, and require a WAF web ACL.
- `aws_pricingplanmanager_subscription` needs AWS provider 6.69 or later. The lock file has 6.75.0.
- The account must not be "using AWS Free Tier". `get-account-plan-state` returned no data, so this is unconfirmed until the subscription is created.

## Design

### 1. `aws-iam` repository (applied first)

Give `website-antoine-delia` the WAF and Pricing Plan Manager permissions: read for the plan and deploy roles, write for the deploy role only. The other sites get nothing new.

### 2. This repository

- **Cache:** replace `forwarded_values` and the three TTL settings with the managed `CachingOptimized` policy.
- **WAF:** a web ACL in `us-east-1`, default allow, with two rules:
  - rate limit: block an IP above 300 requests in 5 minutes;
  - AWS managed Amazon IP reputation list.
- **Plan:** `aws_pricingplanmanager_subscription`, tier `FREE`, covering the distribution and the web ACL.

The Route 53 zone stays out of the plan, because it also serves other subdomains. It keeps its current price.

The www redirect function stays. It belongs to this distribution only, and it still receives query strings, so `?lang=en` keeps redirecting.

## Behaviour changes

- Edge TTL limits widen (1 s to 1 year, was 0 to 1 day). The deploy already sets `Cache-Control` on uploads and invalidates everything, so visitors should see no difference. HTML (`no-cache`) may be held at the edge for 1 second.
- Blocked visitors get a 403.

## Verification

- The plan shows the distribution updated in place, not replaced.
- The subscription status is `ACTIVE`.
- `/`, `/en/`, `/?lang=en`, `www`, a missing page and the security headers behave as before.
- A burst above the rate limit gets a 403, then recovers.

## Rollback

Destroying the subscription cancels a Free plan immediately. The cache policy and web ACL can then be reverted: the web ACL is `create_before_destroy`, so it is detached from the distribution before it is deleted. S3 requests are not covered by the plan.

## Left to the builder

Exact IAM action names, resource names, and file layout.
