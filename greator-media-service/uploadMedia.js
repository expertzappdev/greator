const { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');
const { randomUUID } = require('crypto');

exports.handler  = async (event) => {
    try {

      const s3 = new S3Client({
        region: process.env.REGION,
        endpoint: `https://s3.${process.env.REGION}.amazonaws.com`,
        credentials: {
          accessKeyId: process.env.ACCESS_KEY,
          secretAccessKey: process.env.SECRET_KEY,
        }
      });
    const BUCKET_NAME = process.env.BUCKET_NAME;
    const FOLDER = 'P320';
    if (event.requestContext?.http?.method === "OPTIONS") {
      return {
        statusCode: 200,
        headers: {
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Headers": "Content-Type",
          "Access-Control-Allow-Methods": "POST, OPTIONS"
        },
        body: ''
      };
    }
      // 1. Parse the POST body (JSON string)
      const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
      const { file, originalName, mimeType ,displayName, tags} = body;
      const id = randomUUID();
      if (!file || !originalName) {
        return {
          statusCode: 400,
          body: JSON.stringify({ error: "Missing file or originalName" }),
        };
      }
  
      // 2. Prepare file details
      const extension = originalName;
      const filename = `${id}${extension}`;
      const key = `${FOLDER}/${filename}`;
      const fileContent = Buffer.from(file, 'base64');
      const metadata = {};
      if (displayName) metadata.displayname = displayName;
      if (tags && Array.isArray(tags)) metadata.tags = tags.join(',');
      // 3. Upload to S3
      const putCommand = new PutObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key,
        Body: fileContent,
        ContentType: mimeType || 'application/octet-stream',
        Metadata: metadata,
      });
  
      await s3.send(putCommand);
  
      // 4. Generate presigned URL
      const getCommand = new GetObjectCommand({
        Bucket: BUCKET_NAME,
        Key: key
      });
  
      const url = await getSignedUrl(s3, getCommand, { expiresIn: 3600 }); // 1 hour
  
      return {
        statusCode: 200,
        body: JSON.stringify({
          message: "File uploaded successfully",
          key,
          url,
          uuid: id
        })
      };
  
    } catch (error) {
      console.error("Upload failed:", error);
      return {
        statusCode: 500,
        body: JSON.stringify({
          error: "Upload failed",
          detail: error.message
        })
      };
    }
  };