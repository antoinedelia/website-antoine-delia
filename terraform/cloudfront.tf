locals {
  www_domain_name = "www.${var.domain_name}"

  # AWS managed "SecurityHeadersPolicy". Its HSTS header does not include
  # subdomains, so other hosts of the domain can keep using plain HTTP.
  security_headers_policy_id = "67f7725c-6f97-4210-82d7-5512b31e9d03"
}

resource "aws_cloudfront_function" "redirect_www" {
  name    = "${replace(var.domain_name, ".", "-")}-redirect-www"
  comment = "One address per page on ${var.domain_name}, and folder indexes"
  runtime = "cloudfront-js-2.0"
  publish = true
  code = templatefile("${path.module}/functions/redirect-www.js", {
    domain_name     = var.domain_name
    www_domain_name = local.www_domain_name
  })
}

resource "aws_cloudfront_origin_access_control" "site" {
  name                              = "${replace(var.domain_name, ".", "-")}-site"
  description                       = "Signed access from CloudFront to the private website bucket"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# Flat-rate plans reject the legacy cache settings
data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

resource "aws_cloudfront_distribution" "dist" {
  origin {
    domain_name              = aws_s3_bucket.site.bucket_regional_domain_name
    origin_id                = aws_s3_bucket.site.id
    origin_access_control_id = aws_cloudfront_origin_access_control.site.id
  }
  enabled             = true
  web_acl_id          = aws_wafv2_web_acl.site.arn
  default_root_object = "index.html"

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  aliases = [var.domain_name, local.www_domain_name]

  default_cache_behavior {
    allowed_methods            = ["GET", "HEAD"]
    cached_methods             = ["GET", "HEAD"]
    target_origin_id           = aws_s3_bucket.site.id
    cache_policy_id            = data.aws_cloudfront_cache_policy.caching_optimized.id
    viewer_protocol_policy     = "redirect-to-https"
    response_headers_policy_id = local.security_headers_policy_id
    compress                   = true

    function_association {
      event_type   = "viewer-request"
      function_arn = aws_cloudfront_function.redirect_www.arn
    }
  }

  viewer_certificate {
    acm_certificate_arn      = aws_acm_certificate_validation.cert.certificate_arn
    ssl_support_method       = "sni-only"
    minimum_protocol_version = "TLSv1.2_2021"
  }

  custom_error_response {
    error_code            = "404"
    error_caching_min_ttl = 0
    response_code         = "404"
    response_page_path    = "/404.html"
  }
}
