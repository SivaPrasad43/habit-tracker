#!/usr/bin/env bash
# Puts the reminder function and its alarms on AWS, for the preview environment only.
# Deploy the app first, because the function needs the backend's address, then again afterwards,
# because the app needs the function's address.
#
#   functions/deploy.sh
set -euo pipefail
cd "$(dirname "$0")"

export AWS_REGION="${AWS_REGION:-ap-south-1}" AWS_PAGER="" AWS_AMPLIFY_TELEMETRY=0
APP=cadence-trial
STACK=cadence-trial-reminders
KEY_NAME=/cadence-trial/vapid-private-key

# shellcheck source=/dev/null
source ../.env.reminders

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT

backend_info() {
  aws amplifygen3 backend info --app "$APP" --env preview --query "$1" --output text
}
backend_url=$(backend_info BackendUrl)
publishable_key=$(backend_info PublishableKey)
branch_arn=$(backend_info BranchArn)
[[ $backend_url == https://* && $branch_arn == *":app/$APP/environment/preview/"* ]] ||
  { echo "This is not the preview backend of $APP" >&2; exit 1; }

account=$(aws sts get-caller-identity --query Account --output text)
bucket="$APP-code-$account-$AWS_REGION"
if ! aws s3api head-bucket --bucket "$bucket" 2>/dev/null; then
  aws s3api create-bucket --bucket "$bucket" \
    --create-bucket-configuration "LocationConstraint=$AWS_REGION" --output text
fi

# From a file, so the key never shows up in the list of running programs.
(umask 077 && printf %s "$VAPID_PRIVATE_KEY" >"$work/key")
aws ssm put-parameter --name "$KEY_NAME" --type SecureString --overwrite \
  --value "file://$work/key" --query Version --output text >/dev/null

(cd reminders && pnpm install --prod --frozen-lockfile --silent)
aws cloudformation package --template-file template.yaml \
  --s3-bucket "$bucket" --output-template-file "$work/template.yaml" >/dev/null
aws cloudformation deploy --template-file "$work/template.yaml" --stack-name "$STACK" \
  --capabilities CAPABILITY_IAM CAPABILITY_AUTO_EXPAND --no-fail-on-empty-changeset \
  --parameter-overrides \
  "BackendUrl=$backend_url" "PublishableKey=$publishable_key" "BranchArn=$branch_arn" \
  "VapidSubject=$VAPID_SUBJECT" "VapidPublicKey=$VAPID_PUBLIC_KEY" \
  "VapidPrivateKeyName=$KEY_NAME"

function_url=$(aws cloudformation describe-stacks --stack-name "$STACK" --output text \
  --query "Stacks[0].Outputs[?OutputKey=='FunctionUrl'].OutputValue")
aws amplifygen3 var set REMINDERS_URL "$function_url" --app "$APP" --env preview
aws amplifygen3 var set NEXT_PUBLIC_VAPID_PUBLIC_KEY "$VAPID_PUBLIC_KEY" --app "$APP" --env preview
echo "Done. Deploy the app once more so it knows the function."
