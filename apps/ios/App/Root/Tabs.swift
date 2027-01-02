import DopaminitaKit
import DopaminitaLook
import SwiftUI

struct Tabs: View {
  @Environment(AppModel.self) private var app
  @Environment(\.copy) private var copy
  @Namespace private var space

  var body: some View {
    @Bindable var app = app
    TabView(selection: $app.place) {
      Tab(
        copy("lock.nav.chat"), systemImage: "bubble.left.and.bubble.right.fill",
        value: AppModel.Place.chat
      ) { ChatScreen() }
      Tab(copy("lock.nav.apps"), systemImage: "square.grid.2x2.fill", value: AppModel.Place.apps) {
        AppsScreen()
      }
      Tab(
        copy("lock.nav.guardians"), systemImage: "person.2.fill", value: AppModel.Place.guardians
      ) { GuardiansScreen() }
      Tab(
        copy("lock.nav.settings"), systemImage: "gearshape.fill", value: AppModel.Place.settings
      ) { SettingsScreen() }
    }
    .tabBarMinimizeBehavior(.onScrollDown)
    .tabViewBottomAccessory {
      LockBar().matchedTransitionSource(id: "bar", in: space)
    }
    .sheet(item: $app.sheet) { sheet in
      switch sheet {
      case .ask(let blockId):
        AskSheet(blockId: blockId).navigationTransition(.zoom(sourceID: "bar", in: space))
      case .addApp: AddAppSheet()
      case .editApp(let block): EditAppSheet(block: block)
      case .invite: InviteSheet()
      case .link(let guardian, let link): LinkSheet(guardian: guardian, link: link)
      case .editGuardian(let guardian): EditGuardianSheet(guardian: guardian)
      }
    }
    .choosesApps()
  }
}
