// Saved copies of the page's shape (invented names and numbers, never a real student's), so the parser can be tested.
// When Dal changes the page, paste the new shape here (masked the same way) and fix the parser until the tests pass.
export const submissionHistorySample = `<html>
  <body>
    <table class="d_FG" role="presentation">
      <tr>
        <td class="fl_n fl_top">Assignment</td>
        <td>Sample Assignment</td>
      </tr>
    </table>
    <table
      id="z_a"
      class="d2l-table d2l-grid d_gl"
      type="list"
      summary="List of file submissions for the selected assignments"
      no-column-border
    >
      <tr>
        <th class="d_hch d_gl">Submission ID</th>
        <th class="d_hch d_gl">Submission(s)</th>
        <th class="d_hch d_gl">Date Submitted</th>
      </tr>
      <tr>
        <td class="d_gn d_gt">1000001</td>
        <td class="d_gt"><a href="#">Sample.mp4</a> (file deleted)</td>
        <td class="d_gn d_gt">Dec 4, 2026 9:58 PM</td>
      </tr>
      <tr>
        <td class="d_gn d_gt">1000002</td>
        <td class="d_gt">Sample Student A00000000 comment</td>
        <td class="d_gn d_gt">Dec 5, 2026 12:05 AM</td>
      </tr>
    </table>
  </body>
</html>
`;

export const submissionHistoryEmptySample = `<html>
  <body>
    <table summary="List of file submissions for the selected assignments">
      <tr>
        <th>Submission ID</th>
        <th>Submission(s)</th>
        <th>Date Submitted</th>
      </tr>
    </table>
  </body>
</html>
`;

// One submission with three files: the extra files are on their own rows, with the ID and date blank.
export const submissionHistoryManyFilesSample = `<html><body>
<table summary="List of file submissions for the selected assignments">
<tr><th>Submission ID</th><th>Submission(s)</th><th>Date Submitted</th></tr>
<tr><td>1000003</td><td>One.pdf (1.00 MB)</td><td>Nov 13, 2026 9:00 PM</td></tr>
<tr><td></td><td>Two.pdf (2.00 MB)</td><td></td></tr>
<tr><td></td><td>Three.docx (3.00 MB)</td><td></td></tr>
</table></body></html>`;
