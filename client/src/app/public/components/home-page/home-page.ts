import { Component, DOCUMENT, inject, OnDestroy, OnInit, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { WishesService } from '../../../admin/services/wishes.service';
import { Wish } from '../../../admin/model/wish.model';
import { TuiLoader } from '@taiga-ui/core';
import { Wishlist } from '../wishlist/wishlist';
import { ConfigStore } from '../../../config/config.store';
import { fromEvent, merge, Subject, takeUntil } from 'rxjs';
import { filter, throttleTime } from 'rxjs/operators';

@Component({
  selector: 'app-home-page',
  imports: [
    TuiLoader,
    Wishlist,
  ],
  templateUrl: './home-page.html',
  styleUrl: './home-page.scss',
  providers:[WishesService]
})
export class HomePage implements OnInit ,OnDestroy{
  private wishesService: WishesService = inject(WishesService);
  private configStore: ConfigStore = inject(ConfigStore);
  private document = inject(DOCUMENT);
  private platformId = inject(PLATFORM_ID);

  wishes!: Wish[];

  name!:string;
  description!:string;
  projectNotInstalled = false;

  private $destroy = new Subject<void>();

  ngOnInit() {

    this.loadWishes();
    this.subscribeConfigProject();
    this.reloadWishesWhenPageIsShownAgain();
  }

  /**
   * Browsers restore tabs (and the back/forward cache restores pages)
   * without hitting the server, and a tab can stay open for days,
   * so the list would stay as it was on the first visit.
   * Reload it each time the page becomes visible or focused again.
   */
  reloadWishesWhenPageIsShownAgain() {
    if (!isPlatformBrowser(this.platformId)) {
      return;
    }
    const window = this.document.defaultView!;
    merge(
      fromEvent(this.document, 'visibilitychange').pipe(
        filter(() => this.document.visibilityState === 'visible'),
      ),
      fromEvent<PageTransitionEvent>(window, 'pageshow').pipe(
        filter((event) => event.persisted),
      ),
      fromEvent(window, 'focus'),
    )
      .pipe(throttleTime(5000))
      .pipe(takeUntil(this.$destroy))
      .subscribe(() => this.loadWishes());
  }

  loadWishes(){
    this.wishesService.getAll().subscribe({
      next: (wishes) => {
        this.wishes = wishes;
      },
      error: (error) => {
        console.error('Error fetching wishes:', error);
      }
    });
  }
  subscribeConfigProject(){
    this.configStore.name$.pipe(takeUntil(this.$destroy)).subscribe(name => {
      if(name) {
        this.name = name;
      }else{
        this.projectNotInstalled = true;
      }
    });
    this.configStore.description$.pipe(takeUntil(this.$destroy)).subscribe(description => {
      if(description) {
        this.description = description;
      }else{
        this.projectNotInstalled = true;
      }
    });

  }


  ngOnDestroy() {
    this.$destroy.next();
    this.$destroy.complete();
  }
}
