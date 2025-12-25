# Troubleshooting Guide

## OpenAI API 403 "Country, region, or territory not supported" Error

### What This Error Means
This error typically indicates that OpenAI API access is restricted in your current region or your API key has regional restrictions.

### Solutions

#### Option 1: Use a VPN (Quick Fix)
1. **Connect to a supported region:**
   - United States (recommended)
   - United Kingdom
   - Canada
   - Most European countries
   - Australia

2. **Restart your backend server** after connecting to VPN

3. **Test the connection** by sending a chat message

#### Option 2: Check Your OpenAI Account Settings
1. Visit https://platform.openai.com/settings/organization
2. Check if there are any regional restrictions on your account
3. Verify your billing information is set up correctly
4. Ensure your account is in good standing

#### Option 3: Create a New API Key
1. Go to https://platform.openai.com/api-keys
2. Delete the old key (if needed)
3. Create a new API key
4. Update your `.env` file:
   ```env
   OPENAI_API_KEY=sk-your-new-key-here
   ```
5. Restart your backend server

#### Option 4: Check API Key Permissions
1. Ensure your API key has the necessary permissions
2. Check if you're using an organization API key with restrictions
3. Verify the key hasn't been revoked or expired

### Testing Your Setup

After applying a solution, test by:
1. Sending a message in the chat interface
2. Checking backend logs for OpenAI connection status
3. Verifying responses are generated (or fallback responses appear)

### Fallback Mode

The system includes a fallback response system that works even when OpenAI is unavailable. You'll still be able to chat, but responses will be rule-based rather than AI-generated.

### Need More Help?

- Check OpenAI Status: https://status.openai.com
- OpenAI Support: https://help.openai.com
- Review error logs in your backend console for detailed error messages

