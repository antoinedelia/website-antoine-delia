# CloudFront flat-rate Free plan Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Put `antoinedelia.fr` on the CloudFront flat-rate Free plan so a request flood cannot produce a large bill.

**Architecture:** First widen the site's CI roles in `../aws-iam`. Then, in this repository, move the distribution to a managed cache policy, attach a WAF web ACL, and subscribe both to the plan, all in one Terraform apply.

**Tech Stack:** Terraform, AWS provider 6.75.0 (locked), CloudFront, WAFv2, Pricing Plan Manager.

**Spec:** `docs/superpowers/specs/2026-12-28-cloudfront-flat-rate-plan-design.md`

## Global Constraints

- AWS provider constraint in `terraform/main.tf`: `>= 6.69, < 7.0`.
- Plan tier `FREE`, plan family `CloudFront`.
- No `forwarded_values`, `min_ttl`, `default_ttl` or `max_ttl` on the distribution.
- Web ACL: scope `CLOUDFRONT`, region `us-east-1`, name `antoinedelia-fr`, default action allow.
- Rate limit: 300 requests per IP in 300 seconds, action block.
- Only the `website-antoine-delia` roles gain permissions.
- The Route 53 zone is not part of the plan.
- `aws-iam` is applied by hand from the owner's machine, never by CI.
- Merging to `main` here deploys to production. The owner merges.

## Review Focus

- The subscription is refused (account or distribution ineligible): the web ACL must not stay attached on pay-as-you-go, where it is billed monthly. Task 2, Step 7.
- A real visitor loading every page and asset in one go: no 403. Task 2, Step 6.
- `/?lang=en` after query strings leave the cache configuration: still a 301 to `/en/`. Task 2, Steps 1 and 6.
- A pull request plan once the resources exist: the read-only role can refresh them. Task 2, Step 8.
- A missing permission halfway through the apply: the site keeps serving, and a re-run completes. Task 2, Step 5.

---

### Task 1: CI role permissions (`/home/antoinedelia/Code/aws-iam`)

**Files:**
- Modify: `modules/site-roles/variables.tf`, `modules/site-roles/main.tf`, `sites.tf`

**Interfaces:**
- Produces: module variable `flat_rate_plan_web_acl` (`string`, default `null`): name of the web ACL of a site on a flat-rate plan. `null` grants nothing. Set to `"antoinedelia-fr"` for `website-antoine-delia` only, passed with `try(each.value.flat_rate_plan_web_acl, null)`.

- [ ] **Step 1: Branch**

`git switch -c feat/website-flat-rate-plan`

- [ ] **Step 2: Add the variable and the conditional statements** (use `dynamic "statement"`)

Read document (plan and deploy roles):

| Actions | Resources |
|---|---|
| `wafv2:GetWebACL`, `wafv2:ListTagsForResource` | `arn:aws:wafv2:us-east-1:<account>:global/webacl/<name>/*` |
| `pricingplanmanager:GetSubscription`, `pricingplanmanager:ListSubscriptions` | `*` |

Write document (deploy role):

| Actions | Resources |
|---|---|
| `wafv2:CreateWebACL`, `UpdateWebACL`, `DeleteWebACL`, `TagResource`, `UntagResource` | the web ACL ARN above, and `arn:aws:wafv2:us-east-1:<account>:global/managedruleset/*/*` |
| `pricingplanmanager:CreateSubscription`, `UpdateSubscription`, `CancelSubscription`, `CancelSubscriptionChange`, `AssociateResourcesToSubscription`, `DisassociateResourcesFromSubscription` | `*` |

Pricing Plan Manager actions have no resource-level permissions, so this role can act on any subscription in the account. Add a comment saying so.

- [ ] **Step 3: Verify**

Run: `terraform fmt -check -recursive && terraform validate && terraform plan -out=tfplan`
Expected: only the `read` and `write` role policies of `website-antoine-delia` change. No other site appears.

- [ ] **Step 4: Commit, then apply once the owner has seen the plan**

```bash
git add modules sites.tf
git commit -m "feat: let website-antoine-delia manage its flat-rate plan"
terraform apply tfplan
```

---

### Task 2: WAF, cache policy and subscription (this repository)

**Files:**
- Create: `terraform/waf.tf`
- Modify: `terraform/main.tf`, `terraform/cloudfront.tf`, `terraform/.terraform.lock.hcl`, `README.md`

**Interfaces:**
- Consumes: the Task 1 permissions; the web ACL name `antoinedelia-fr`.
- Produces: `aws_wafv2_web_acl.site` (provider `aws.us_east_1`), `aws_pricingplanmanager_subscription.site`.

- [ ] **Step 1: Record the current behaviour**

Branch `feat/cloudfront-flat-rate-plan`, then:

```bash
smoke() {
  for u in / /en/ '/?lang=en' /en /index.html /does-not-exist /css/site.css; do
    curl -s -o /dev/null -w "$u %{http_code} %{redirect_url}\n" "https://antoinedelia.fr$u"
  done
  curl -s -o /dev/null -w "www %{http_code} %{redirect_url}\n" https://www.antoinedelia.fr/
  curl -sI https://antoinedelia.fr/ | grep -iE '^(strict-transport|x-content-type|x-frame|referrer-policy|cache-control)' | sort
}
smoke > /tmp/flat-rate-before.txt
```

Expected: 200 for `/`, `/en/`, CSS; 301 for `/?lang=en`, `/en`, `/index.html`, `www`; 404 for the missing page.

- [ ] **Step 2: Write the Terraform**

- `main.tf`: set the provider constraint.
- `cloudfront.tf`: remove `forwarded_values` and the TTLs; set `cache_policy_id` from `data "aws_cloudfront_cache_policy"` named `Managed-CachingOptimized`; set `web_acl_id = aws_wafv2_web_acl.site.arn`.
- `waf.tf`: the web ACL with two rules, each with CloudWatch metrics and sampled requests enabled:
  - priority 0, `rate-limit`: rate-based, key `IP`, block;
  - priority 1, `ip-reputation`: managed group `AWSManagedRulesAmazonIpReputationList`, vendor `AWS`, no action override.
- `waf.tf`: the subscription, with `resource_arns` set to the distribution ARN and the web ACL ARN.

- [ ] **Step 3: Verify locally**

Run in `terraform/`: `terraform init -backend=false -upgrade=false && terraform fmt -check && terraform validate`
Expected: `Success! The configuration is valid.`

- [ ] **Step 4: Commit, open a pull request, read the CI plan**

Add to the README's infrastructure description that the distribution is on the Free plan behind a WAF rate limit.

Commit message: `feat: move to the CloudFront flat-rate Free plan`

Expected plan: 2 to add (web ACL, subscription), 1 to change (distribution, in place), 0 to destroy.

- [ ] **Step 5: Owner merges; watch the deploy**

Run: `gh run watch`
Expected: success. On `AccessDenied`, add exactly the named action in `aws-iam`, apply, and re-run the workflow. The distribution keeps serving in the meantime.

- [ ] **Step 6: Verify production**

- `smoke | diff /tmp/flat-rate-before.txt -` prints nothing.
- `aws pricingplanmanager list-subscriptions --region us-east-1` shows one `FREE` subscription, `ACTIVE`.
- Load `/` and `/en/` in a browser with the cache disabled: no 403 in the network tab.
- `for i in $(seq 600); do curl -s -o /dev/null -w '%{http_code}\n' https://antoinedelia.fr/; done | sort | uniq -c` shows some 403. Ten minutes later, `/` answers 200.

- [ ] **Step 7: Only if the subscription is refused**

Revert the merge commit, so the web ACL is detached and destroyed. Report the `ValidationException` message to the owner.

- [ ] **Step 8: Check the read-only role**

Re-run the latest pull request workflow, or open the next one.
Expected: `terraform plan` reports no changes and no `AccessDenied`.
