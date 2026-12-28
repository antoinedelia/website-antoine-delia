# The site is on the CloudFront flat-rate Free plan: CloudFront and WAF cost $0,
# without overage charges, even under a flood of requests. The plan requires a
# web ACL.
resource "aws_wafv2_web_acl" "site" {
  provider = aws.us_east_1

  name        = replace(var.domain_name, ".", "-")
  description = "Protects ${var.domain_name}"
  scope       = "CLOUDFRONT"

  # Detach from the distribution before deleting, or removing it deadlocks
  lifecycle {
    create_before_destroy = true
  }

  default_action {
    allow {}
  }

  rule {
    name     = "rate-limit"
    priority = 0

    action {
      block {}
    }

    statement {
      rate_based_statement {
        aggregate_key_type    = "IP"
        limit                 = 300
        evaluation_window_sec = 300
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "rate-limit"
      sampled_requests_enabled   = true
    }
  }

  rule {
    name     = "ip-reputation"
    priority = 1

    override_action {
      none {}
    }

    statement {
      managed_rule_group_statement {
        name        = "AWSManagedRulesAmazonIpReputationList"
        vendor_name = "AWS"
      }
    }

    visibility_config {
      cloudwatch_metrics_enabled = true
      metric_name                = "ip-reputation"
      sampled_requests_enabled   = true
    }
  }

  visibility_config {
    cloudwatch_metrics_enabled = true
    metric_name                = replace(var.domain_name, ".", "-")
    sampled_requests_enabled   = true
  }
}

resource "aws_pricingplanmanager_subscription" "site" {
  plan_family = "CloudFront"
  plan_tier   = "FREE"

  resource_arns = [
    aws_cloudfront_distribution.dist.arn,
    aws_wafv2_web_acl.site.arn,
  ]
}
