lesson({
  id: 'object-storage', title: 'Object storage', line: 'Where photos and videos should live',
  idea: 'Files go to object storage, facts about files go to the database, and big uploads never pass through your servers.',
  stage: sketch({
    label: 'Uploading a photo straight to object storage',
    map: ['phone api db', 'cdn bucket worker'],
    boxes: { phone: 'client:Phone', api: ['service:API', 'Decides who may upload and hands out a signed link. It never touches the file.'], db: ['store:Database', 'Owner, size, status and the name of the file. Not the file.'], bucket: ['store:Bucket', 'Object storage such as S3. Cheap, almost endless, and every file is kept on several machines.'], worker: ['service:Worker', 'Makes small versions, checks for viruses and bad content.'], cdn: 'edge:CDN' },
    wires: 'phone-api api-db ?phone-bucket bucket-worker worker-db cdn-bucket phone-cdn',
    flows: [
      { name: 'Upload', steps: [
        ['Ask for permission', 'The app says: a photo, 4 MB.', 'phone>api>db=new photo', 'db wait uploading'],
        ['Get a signed link', 'It allows this one file, for a few minutes, up to this size.', 'api>phone=signed link', 'phone ok has a link'],
        ['Send the file straight there', 'Your servers do not carry 4 MB. A big file goes in parts, and a failed part is sent again alone.', 'phone>bucket=4 MB', 'bucket ok original'],
        ['Work in the background', 'The bucket sends an event and a worker makes small versions.', 'bucket>worker>bucket=3 sizes', 'worker ok resized; bucket ok 4 files'],
        ['Mark it ready', 'Only now does the photo show up for others.', 'worker>db=ready', 'db ok ready'],
      ] },
      { name: 'View', steps: [
        ['The app has a CDN link', 'The API returned the address, not the bytes.', 'phone>cdn=photo, small', 'cdn wait not here yet'],
        ['Only the first view goes further', 'After that the file is served from near the user.', 'cdn>bucket>cdn', 'cdn ok saved'],
        ['Fast and cheap', 'The API and the database did nothing.', 'cdn>phone=20 KB', 'phone ok shown'],
      ] },
    ],
  }),
  points: [
    ['Object storage', 'A key and a file. You replace the whole file, you do not edit a part of it.'],
    ['Block storage', 'A disk for one machine. Databases use this.'],
    ['File storage', 'A shared folder with paths, for programs that expect one.'],
    ['Storage classes', 'Files nobody opens can move to a colder and cheaper class by themselves after some weeks.'],
  ],
  use: ['Photos, video, backups, logs, exports', 'Anything over about 1 MB', 'Static websites'],
  avoid: ['Files inside database rows', 'Public buckets. Keep them private and use signed links', 'Trusting the file type the client claims'],
  say: 'The client asks the API for a signed upload link and sends the file straight to object storage. An event starts a worker that makes the sizes we need. The database holds only the key and the status, and all views go through the CDN.',
  questions: [
    ['What about uploads that never finish?', 'The database row stays in "uploading". A daily job deletes rows and parts older than a day.'],
    ['How do you avoid storing the same file twice?', 'Name the file by the hash of its content. The same content gives the same name. Count the owners before you delete it.'],
    ['How safe are the files?', 'Large providers keep copies in several buildings and quote eleven nines of durability. That does not protect you from your own delete, so turn on versioning.'],
  ],
  more: ['cdn', 'queues', 'instagram', 'youtube'],
});
