const { S3Client, PutObjectCommand, GetObjectCommand, ListObjectsV2Command,HeadObjectCommand } = require('@aws-sdk/client-s3');
const { getSignedUrl } = require('@aws-sdk/s3-request-presigner');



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
    const uuids = body.uuids;
    const pageSize = body.pageSize || 5;
    const pageIndex = body.pageIndex || 1;
    if (!Array.isArray(uuids) || uuids.length === 0) {
      return {
        statusCode: 400,
        body: JSON.stringify({ error: 'No UUIDs provided' }),
      };
    }

    let allObjects = [];
    let token;
    do {
      const listCommand = new ListObjectsV2Command({
        Bucket: BUCKET_NAME,
        Prefix: `${FOLDER}/`,
        ContinuationToken: token,
      });
      const listResponse = await s3.send(listCommand);
      allObjects.push(...(listResponse.Contents || []));
      token = listResponse.IsTruncated ? listResponse.NextContinuationToken : null;
    } while (token);

    const matchedFiles = allObjects.filter(item =>
      uuids.some(uuid => item.Key.includes(uuid))
    );

    const start = (pageIndex - 1) * pageSize;
    const end = start + pageSize;
    const paginatedFiles = matchedFiles.slice(start, end);

    const results = await Promise.allSettled(
      paginatedFiles.map(async (item) => {
        const getCommand = new GetObjectCommand({ Bucket: BUCKET_NAME, Key: item.Key });
        const headCommand = new HeadObjectCommand({ Bucket: BUCKET_NAME, Key: item.Key });
        const [url, headData] = await Promise.all([
          getSignedUrl(s3, getCommand, { expiresIn: 3600 }),
          s3.send(headCommand),
        ]);

        const metadata = {
          displayName: headData.Metadata?.['displayname'] || null,
          tags: headData.Metadata?.['tags']
            ? headData.Metadata['tags'].split(',')
            : [],
        };

        return {
          key: item.Key,
          url,
          metadata,
        };
      })
    );

    const success = results.filter(r => r.status === 'fulfilled').map(r => r.value);
    const hasMore = end < matchedFiles.length;

    return {
      statusCode: 200,
      body: JSON.stringify({
        message: 'Fetched media',
        count: success.length,
        files: success,
        totalItems: matchedFiles.length,
        nextPage: end < matchedFiles.length ? pageIndex + 1 : null,
        hasMore
      }),
    };
  } catch (err) {
    console.error('Error:', err);
    return {
      statusCode: 500,
      body: JSON.stringify({ error: 'Server error', detail: err.message }),
    };
  }
};
