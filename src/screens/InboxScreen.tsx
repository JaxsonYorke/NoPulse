import AnnouncementList from '../components/views/AnnouncementList';
import ScreenContainer from '../components/layout/ScreenContainer';
import TopBar from '../components/layout/TopBar';

export default function InboxScreen() {
  return (
    <ScreenContainer>
      <TopBar kind="main" title="Inbox" />
      <AnnouncementList />
    </ScreenContainer>
  );
}
