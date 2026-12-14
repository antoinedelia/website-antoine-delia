resource "aws_s3_bucket" "site" {
  bucket = var.bucket_name
}

# No longer used by CloudFront, and unreachable now that the bucket is private.
# Kept for one release so that switching back stays a simple revert.
resource "aws_s3_bucket_website_configuration" "site" {
  bucket = aws_s3_bucket.site.id
  index_document {
    suffix = "index.html"
  }
}

resource "aws_s3_bucket_ownership_controls" "site" {
  bucket = aws_s3_bucket.site.id
  rule {
    object_ownership = "BucketOwnerPreferred"
  }
}

# The order matters to avoid downtime: CloudFront must have finished switching
# to signed requests (the policy references the distribution, so Terraform waits
# for it) before public access is removed.
resource "aws_s3_bucket_policy" "site" {
  bucket = aws_s3_bucket.site.id

  policy = jsonencode({
    Version = "2012-10-17"
    Statement = [
      {
        Sid       = "CloudFrontRead"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = "s3:GetObject"
        Resource  = "${aws_s3_bucket.site.arn}/*"
        Condition = {
          StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.dist.arn }
        }
      },
      {
        # Without it, S3 answers 403 instead of 404 for missing files
        Sid       = "CloudFrontList"
        Effect    = "Allow"
        Principal = { Service = "cloudfront.amazonaws.com" }
        Action    = "s3:ListBucket"
        Resource  = aws_s3_bucket.site.arn
        Condition = {
          StringEquals = { "AWS:SourceArn" = aws_cloudfront_distribution.dist.arn }
        }
      },
    ]
  })
}

resource "aws_s3_bucket_acl" "site" {
  bucket = aws_s3_bucket.site.id
  acl    = "private"

  depends_on = [
    aws_s3_bucket_ownership_controls.site,
    aws_s3_bucket_policy.site
  ]
}

resource "aws_s3_bucket_public_access_block" "site" {
  bucket = aws_s3_bucket.site.id

  block_public_acls       = true
  block_public_policy     = true
  ignore_public_acls      = true
  restrict_public_buckets = true

  depends_on = [
    aws_s3_bucket_policy.site,
    aws_s3_bucket_acl.site
  ]
}
