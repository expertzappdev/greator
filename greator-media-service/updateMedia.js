const { S3Client, CopyObjectCommand } = require('@aws-sdk/client-s3');

const s3 = new S3Client({
  region: process.env.REGION,
  credentials: {
    accessKeyId: process.env.ACCESS_KEY,
    secretAccessKey: process.env.SECRET_KEY,
  },
});

const BUCKET_NAME = process.env.BUCKET_NAME;

exports.handler = async (event) => {
  try {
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
    const body = typeof event.body === 'string' ? JSON.parse(event.body) : event.body;
    const { fileKey, displayName, tags } = body;

    if (!fileKey) {
      return {
        statusCode: 400,
        body: JSON.stringify({ message: "Missing required field: fileKey" }),
      };
    }
    const fullKey = fileKey.startsWith('P320/')
    ? fileKey
    : `P320/${fileKey}`;
    const copyParams = {
      Bucket: BUCKET_NAME,
      CopySource: `${BUCKET_NAME}/${fileKey}`,
      Key: fullKey,
      MetadataDirective: 'REPLACE',
      Metadata: {
        displayname: displayName || '',
        tags: (tags || []).join(','),
      },
    };

    const command = new CopyObjectCommand(copyParams);
    await s3.send(command);

    return {
      statusCode: 200,
      body: JSON.stringify({ message: 'Metadata updated successfully' }),
    };
  } catch (err) {
    console.error('Error updating metadata:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ message: 'Internal Server Error', error: err.message }),
    };
  }
};
