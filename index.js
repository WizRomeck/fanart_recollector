import 'dotenv/config';
import { Client, GatewayIntentBits } from 'discord.js';
import { createClient } from '@supabase/supabase-js';
import { parseMetadata } from './parser.js';

// Verify environment variables
const {
  DISCORD_TOKEN,
  CHANNEL_ID,
  SUPABASE_URL,
  SUPABASE_KEY
} = process.env;

if (!DISCORD_TOKEN || !CHANNEL_ID || !SUPABASE_URL || !SUPABASE_KEY) {
  console.error('❌ Error: Missing required environment variables. Please check your .env file.');
  process.exit(1);
}

// Auto-format SUPABASE_URL if only the project reference ID is provided
let resolvedSupabaseUrl = SUPABASE_URL.trim();
if (!resolvedSupabaseUrl.startsWith('http://') && !resolvedSupabaseUrl.startsWith('https://')) {
  if (/^[a-zA-Z0-9]{20}$/.test(resolvedSupabaseUrl)) {
    resolvedSupabaseUrl = `https://${resolvedSupabaseUrl}.supabase.co`;
    console.log(`ℹ️ Auto-formatting Supabase project reference ID to: ${resolvedSupabaseUrl}`);
  }
}

// Initialize Supabase Client
const supabase = createClient(resolvedSupabaseUrl, SUPABASE_KEY);

// Initialize Discord Client
const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

// Supported image types
const SUPPORTED_IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

client.once('ready', () => {
  console.log(`🤖 Bot is online and logged in as ${client.user.tag}`);
  console.log(`Watching channel ID: ${CHANNEL_ID}`);
});

client.on('messageCreate', async (message) => {
  // 1. Filter out bot messages and check channel ID
  if (message.author.bot) return;
  if (message.channelId !== CHANNEL_ID) return;

  // Filter image attachments
  const imageAttachments = message.attachments.filter(attachment => {
    const contentType = attachment.contentType;
    return contentType && SUPPORTED_IMAGE_TYPES.includes(contentType.toLowerCase());
  });

  if (imageAttachments.size === 0) {
    return; // No valid images to process
  }

  console.log(`📩 Processing message from @${message.author.username} (${message.author.id}) with ${imageAttachments.size} image(s)...`);

  // 2. Parse metadata from the message text
  const metadata = parseMetadata(message.content);
  console.log('Parsed metadata:', metadata);

  let successCount = 0;
  let index = 0;

  // Convert map of attachments to an array to iterate sequentially
  const attachmentsArray = Array.from(imageAttachments.values());

  // 3. Process each attachment
  for (const attachment of attachmentsArray) {
    try {
      console.log(`[${index + 1}/${attachmentsArray.length}] Downloading image from: ${attachment.url}`);
      
      // Fetch the image as arrayBuffer and convert to Buffer
      const response = await fetch(attachment.url);
      if (!response.ok) {
        throw new Error(`Failed to download image. Status: ${response.status} ${response.statusText}`);
      }
      
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      // Determine extension from original filename
      const originalName = attachment.name || 'image.png';
      const extension = originalName.split('.').pop() || 'png';
      
      // Generate a unique file name to avoid collisions
      // e.g. 123456789_1718000000000_0_png
      const fileName = `${message.author.id}_${Date.now()}_${index}_${extension}`;

      console.log(`Uploading to Supabase Storage bucket 'fanarts' as: ${fileName}`);

      // Upload to Supabase Storage
      const { error: uploadError } = await supabase.storage
        .from('fanarts')
        .upload(fileName, buffer, {
          contentType: attachment.contentType,
          upsert: false
        });

      if (uploadError) {
        throw new Error(`Supabase Storage upload failed: ${uploadError.message}`);
      }

      // Obtain public URL
      const { data: { publicUrl } } = supabase.storage
        .from('fanarts')
        .getPublicUrl(fileName);

      console.log(`Image public URL: ${publicUrl}`);

      console.log('Inserting metadata into Postgres table...');

      // Insert record into Supabase PostgreSQL Database
      const { error: dbError } = await supabase
        .from('fanarts')
        .insert({
          discord_user: message.author.username,
          discord_user_id: message.author.id,
          image_url: publicUrl,
          author_name: metadata.author_name,
          instagram: metadata.instagram,
          twitter_x: metadata.twitter_x
        });

      if (dbError) {
        // If DB insert fails, we log it and attempt to clean up the uploaded storage file
        console.error(`Postgres insert failed: ${dbError.message}. Rolling back storage upload...`);
        await supabase.storage.from('fanarts').remove([fileName]).catch(err => {
          console.error(`Failed to rollback/remove storage file ${fileName}:`, err.message);
        });
        throw dbError;
      }

      console.log(`✅ Successfully processed image ${fileName}`);
      successCount++;
    } catch (err) {
      console.error(`❌ Error processing attachment #${index + 1} (${attachment.name}):`, err.message);
    }
    index++;
  }

  // 4. React with emoji 🎨 if at least one image was fully uploaded and recorded
  if (successCount > 0) {
    try {
      await message.react('🎨');
      console.log(`🎨 Reacted to message ${message.id} with art emoji.`);
    } catch (reactErr) {
      console.error('Failed to react to message:', reactErr.message);
    }
  }
});

// Error handling for unexpected client errors
client.on('error', (err) => {
  console.error('Discord client encountered an error:', err);
});

// Log in to Discord
client.login(DISCORD_TOKEN);
